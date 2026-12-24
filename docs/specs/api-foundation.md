# Feature Spec: API Foundation (Express + Prisma + PostgreSQL)

> **Status:** Draft v1.0  
> **Service:** `chessspark-api`  
> **Tests:** `src/app.test.ts` (Vitest + Supertest)

---

## 1. Goal
Set up the **Express.js + TypeScript** backend skeleton and connect it to **local PostgreSQL** using **Prisma ORM**, with a health endpoint to verify the server and database are running.

---

## 2. Environment Variables (`.env`)
- `PORT` — HTTP port (default `3000`)
- `DATABASE_URL` — PostgreSQL connection string (e.g. `postgresql://postgres:YOUR_PASSWORD@localhost:5432/chessspark?schema=public`)

---

## 3. Endpoints

### `GET /health`
Checks whether the API process and PostgreSQL database are reachable.

**Response `200 OK` (database reachable):**
```json
{
  "status": "ok",
  "service": "chessspark-api",
  "database": "connected"
}
```

**Response `503 Service Unavailable` (database unreachable):**
```json
{
  "status": "degraded",
  "service": "chessspark-api",
  "database": "disconnected"
}
```

---

## 4. Database Models (Prisma Schema — MVP)
Matches `PRD.md` Section 8:
- `User` (`authProvider`, `authSubject`, `email`, `displayName`, `avatarUrl`, `puzzleRating`, `xp`, `level`, `currentStreak`, `longestStreak`, `lastSolvedDate`, `timezone`, `isPro`, `adsEnabled`, `createdAt`)
- `Puzzle` (`id` Lichess PuzzleId, `fen`, `moves` String[], `rating`, `popularity`, `themes` String[], `openingTags`)
- `PuzzleAttempt` (`userId`, `puzzleId`, `solved`, `mistakes`, `usedHint`, `xpEarned`, `ratingDelta`, `durationMs`, `attemptedAt`)
- `Badge` (`code`, `title`, `description`, `iconName`, `ruleConfig` Json)
- `UserBadge` (`userId`, `badgeCode`, `earnedAt`)
