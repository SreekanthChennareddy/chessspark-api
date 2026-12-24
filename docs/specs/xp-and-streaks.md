# Feature Spec: XP, Levels, Streaks & Puzzle Move Validation

> **Status:** Draft v1.0  
> **Package:** `packages/shared`  
> **Tests:** `packages/shared/src/*.test.ts` (Vitest)

---

## 1. XP Rules (`calculateXp`)

Given a completed puzzle attempt:

| Condition | XP Earned |
| :--- | :--- |
| Not solved (`solved: false`) | `0` |
| Solved, **0 mistakes**, **no hint** | `20` |
| Solved, **1+ mistakes**, **no hint** | `12` |
| Solved, **hint used** (regardless of mistakes) | `6` |

### Daily Goal Bonus
- Solving **5 puzzles in a single day** grants a one-time **`+25 XP`** bonus for that day (`DAILY_GOAL_COUNT = 5`, `DAILY_GOAL_BONUS_XP = 25`).

---

## 2. Level Progression (`getLevelProgress`)

Simple progressive curve:
- To advance from **Level `n`** to **Level `n + 1`**, you need **`n * 100` XP**.
  - Level 1 → 2: `100 XP` (total `100`)
  - Level 2 → 3: `200 XP` (total `300`)
  - Level 3 → 4: `300 XP` (total `600`)
- Input `totalXp` less than `0` is clamped to `0`.
- Output: `{ level, xpInCurrentLevel, xpForNextLevel, totalXp }`.

---

## 3. Daily Streak Rules (`updateStreak`)

Dates are passed as simple calendar strings in the user's local timezone: `"YYYY-MM-DD"`.

| Scenario | New `currentStreak` |
| :--- | :--- |
| First ever solve (`lastSolvedDate: null`) | `1` |
| Same day (`today === lastSolvedDate`) | unchanged |
| Consecutive day (`today === lastSolvedDate + 1 day`) | `currentStreak + 1` |
| Missed 1+ days (`today > lastSolvedDate + 1 day`) | reset to `1` |
| Backwards date (`today < lastSolvedDate`, e.g. clock/timezone shift) | unchanged (safe no-op) |

- `longestStreak` is always `max(previousLongestStreak, newCurrentStreak)`.
- `didIncrement` is `true` only when the streak actually increased (or started at 1).

---

## 4. Puzzle Move Validation (`checkPuzzleMove`)

Lichess puzzle format:
- `fen`: starting board position (before the opponent's blunder).
- `moves`: array of UCI moves, e.g. `["e2e4", "e7e5", "g1f3"]`.
  - `moves[0]` is the **opponent's setup move** (played automatically on screen).
  - `moves[1]` is the **player's 1st expected move**.
  - `moves[2]` is the **opponent's forced reply** (if any).
  - `moves[3]` is the **player's 2nd expected move**, and so on.

Given the current `fen` (after setup/previous replies), `expectedUci`, optional `nextReplyUci`, and the player's `attemptedUci`:
- Check legality using `chess.js`.
- If the move is **illegal** → return `{ status: "illegal" }`.
- If the move is legal and matches `expectedUci` (case-insensitive):
  - If there is no `nextReplyUci` → `{ status: "solved", replyUci: null, fenAfterMove }`.
  - If there is a `nextReplyUci` → `{ status: "correct", replyUci: nextReplyUci, fenAfterMove }`.
- If the move is legal but does **not** match `expectedUci`:
  - Return `{ status: "wrong" }`.
