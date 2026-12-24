# Feature Spec: Puzzles API (`GET /puzzles/next`) & Data Import

> **Status:** Draft v1.0  
> **Service:** `chessspark-api`  
> **Tests:** `src/routes/puzzles.test.ts` (Vitest + Supertest)

---

## 1. Goal
Load rated chess puzzles into PostgreSQL and expose an endpoint so the mobile app can fetch the next puzzle matched by difficulty rating and optional theme.

---

## 2. Endpoint: `GET /puzzles/next`

### Query Parameters (validated with Zod)
| Param | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `rating` | integer (`100–3500`) | `800` | Target puzzle difficulty rating. |
| `theme` | string (optional) | — | Filter puzzles containing this tag (e.g., `mateIn1`, `fork`). |

### Matching Rules
1. Prefer puzzles with `rating` between `rating - 200` and `rating + 200` (and matching `theme` if provided).
2. If none match that range, fall back to any puzzle matching `theme` (ordered by closest rating).
3. Return a randomly picked puzzle from the matched candidates so the player sees variety.

### Responses
- **`200 OK`:**
```json
{
  "puzzle": {
    "id": "demo-fools-mate",
    "fen": "...",
    "moves": ["f2f3", "d8h4"],
    "rating": 400,
    "popularity": 100,
    "themes": ["mateIn1", "short"]
  }
}
```
- **`400 Bad Request`:** Invalid query params (e.g. `?rating=abc` or `?rating=-50`).
- **`404 Not Found`:** No puzzle found in database matching the criteria.

---

## 3. Data Scripts
- `scripts/seed-puzzles.ts` — Inserts a small set of starter puzzles (safe to re-run via `upsert`).
- `scripts/import-lichess-csv.ts` — Streams a downloaded Lichess CC0 CSV (`lichess_db_puzzle.csv`), filters by `popularity >= 85` and `nbPlays >= 100`, and batch-inserts into PostgreSQL.
