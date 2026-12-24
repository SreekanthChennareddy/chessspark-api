import { z } from "zod";

/**
 * Zod schemas define BOTH:
 * 1. Runtime validation (checks incoming JSON in Express).
 * 2. TypeScript types (generated automatically with z.infer).
 */

export const PuzzleAttemptInputSchema = z.object({
  solved: z.boolean(),
  mistakes: z.number().int().min(0),
  usedHint: z.boolean(),
  durationMs: z.number().int().min(0).optional(),
});

// TypeScript type generated from the Zod schema above:
export type PuzzleAttemptInput = z.infer<typeof PuzzleAttemptInputSchema>;

export const PuzzleSchema = z.object({
  id: z.string().min(1),
  fen: z.string().min(1),
  moves: z.array(z.string().min(4)).min(2),
  rating: z.number().int().min(100),
  popularity: z.number().int(),
  themes: z.array(z.string()),
});

export type Puzzle = z.infer<typeof PuzzleSchema>;

export const AuthProviderSchema = z.enum(["google", "apple"]);
export type AuthProvider = z.infer<typeof AuthProviderSchema>;
