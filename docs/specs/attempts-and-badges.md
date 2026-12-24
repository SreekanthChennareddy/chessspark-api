# Feature Spec: Attempts, Real XP/Streaks/Rating & Badges

> **Status:** Draft v1.0  
> **Service:** `chessspark-api`  
> **Tests:** `src/core/badges.test.ts` (Vitest), `src/routes/attempts.test.ts` (Supertest)

---

## 1. Goal
Persist puzzle attempts in PostgreSQL and keep each player's **XP**, **level**, **daily streak**, **puzzle rating**, and **badges** accurate and saved across app restarts.

*(Pre-Auth Note: Until Feature 5 adds Google/Apple OAuth, routes operate on a local `demo-local-user` record auto-created in PostgreSQL so persistence works immediately.)*

---

## 2. Rating Delta Rules (`calculateRatingDelta`)
Simple, predictable rating change per attempt (no complex Glicko math in MVP):
- **Solved, 0 mistakes, no hint:** `+12` (or `+16` if `puzzleRating > userRating + 100`)
- **Solved, with mistakes or hint:** `+4`
- **Not solved (`solved: false`):** `-6` (rating clamped to minimum `100`)

---

## 3. Starter Badges (8 Badges)
| Code | Title | Unlock Rule |
| :--- | :--- | :--- |
| `first_spark` | First Spark | Solve 1 puzzle |
| `warming_up` | Warming Up | Solve 10 puzzles |
| `tactic_hunter` | Tactic Hunter | Solve 50 puzzles |
| `century_club` | Century Club | Solve 100 puzzles |
| `streak_3` | 3-Day Flame | Reach a 3-day streak |
| `streak_7` | Week Warrior | Reach a 7-day streak |
| `fork_master` | Fork Master | Solve 15 `fork` puzzles |
| `sharp_mind` | Sharp Mind | Solve 5 puzzles in a row cleanly (0 mistakes, no hint) |

---

## 4. Endpoints

### `GET /me`
Returns the player's profile, `levelProgress`, `solvedCount`, `earnedBadgeCodes`, and feature flags (`isPro: false`, `adsEnabled: false`).

### `GET /badges`
Returns all defined badges with `unlocked: boolean` and `earnedAt: string | null`.

### `POST /puzzles/:id/attempt`
**Request body** (validated with `PuzzleAttemptInputSchema`):
```json
{
  "solved": true,
  "mistakes": 0,
  "usedHint": false,
  "durationMs": 4200
}
```
Optionally accepts `today: "YYYY-MM-DD"` (defaults to server UTC date).

**Behavior (inside a Prisma transaction):**
1. Verify the puzzle exists (`404` if not).
2. Calculate `xpEarned` (plus `+25 XP` daily goal bonus on the 5th solve of the day), `ratingDelta`, new `level`, and updated `streak`.
3. Insert `PuzzleAttempt`, update `User`, check & insert newly unlocked `UserBadge` rows.
4. Return `200 OK` with `{ xpEarned, bonusXp, ratingDelta, user, unlockedBadges }`.
