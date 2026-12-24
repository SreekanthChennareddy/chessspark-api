import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { PuzzleAttemptInputSchema, type Puzzle } from "../core/schemas.js";
import {
  submitAttemptInDb,
  type SubmitAttemptResult,
} from "../services/playerService.js";

// Query parameters are strings in Express, so z.coerce.number() converts "800" -> 800.
export const NextPuzzleQuerySchema = z.object({
  rating: z.coerce.number().int().min(100).max(3500).default(800),
  theme: z.string().trim().min(1).optional(),
  excludeId: z.string().trim().min(1).optional(),
});

export type NextPuzzleQuery = z.infer<typeof NextPuzzleQuerySchema>;

export type FindNextPuzzleFn = (query: NextPuzzleQuery) => Promise<Puzzle | null>;
export type SubmitAttemptFn = (
  puzzleId: string,
  input: z.infer<typeof PuzzleAttemptInputSchema>
) => Promise<SubmitAttemptResult | null>;

/**
 * Default PostgreSQL query: tries rating ±200 first, then falls back to closest match.
 */
export async function findNextPuzzleInDb(
  query: NextPuzzleQuery
): Promise<Puzzle | null> {
  const themeFilter = query.theme ? { has: query.theme } : undefined;
  const excludeFilter = query.excludeId ? { not: query.excludeId } : undefined;

  const candidates = await prisma.puzzle.findMany({
    where: {
      id: excludeFilter,
      rating: {
        gte: query.rating - 200,
        lte: query.rating + 200,
      },
      themes: themeFilter,
    },
    take: 25,
    select: {
      id: true,
      fen: true,
      moves: true,
      rating: true,
      popularity: true,
      themes: true,
    },
  });

  if (candidates.length >= 2) {
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }

  // Widen search (e.g. small starter DB) so players don't repeat the same 1-2 puzzles.
  const widerCandidates = await prisma.puzzle.findMany({
    where: {
      id: excludeFilter,
      themes: themeFilter,
    },
    take: 25,
    select: {
      id: true,
      fen: true,
      moves: true,
      rating: true,
      popularity: true,
      themes: true,
    },
  });

  if (widerCandidates.length > 0) {
    const randomIndex = Math.floor(Math.random() * widerCandidates.length);
    return widerCandidates[randomIndex];
  }

  if (candidates.length > 0) {
    return candidates[0];
  }

  // Absolute fallback if only 1 puzzle matches the theme in the entire DB.
  return prisma.puzzle.findFirst({
    where: { themes: themeFilter },
    orderBy: { rating: "asc" },
    select: {
      id: true,
      fen: true,
      moves: true,
      rating: true,
      popularity: true,
      themes: true,
    },
  });
}

export function createPuzzlesRouter(
  findNextPuzzle: FindNextPuzzleFn = findNextPuzzleInDb,
  submitAttempt: SubmitAttemptFn = submitAttemptInDb
): Router {
  const router = Router();

  router.get("/next", async (req: Request, res: Response) => {
    const parsed = NextPuzzleQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid query parameters",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const puzzle = await findNextPuzzle(parsed.data);

    if (!puzzle) {
      res.status(404).json({ error: "No matching puzzle found" });
      return;
    }

    res.status(200).json({ puzzle });
  });

  router.post("/:id/attempt", async (req: Request, res: Response) => {
    const parsed = PuzzleAttemptInputSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid attempt payload",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await submitAttempt(req.params.id, parsed.data);

    if (!result) {
      res.status(404).json({ error: "Puzzle not found" });
      return;
    }

    res.status(200).json(result);
  });

  return router;
}
