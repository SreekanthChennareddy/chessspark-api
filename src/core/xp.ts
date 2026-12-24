import type { PuzzleAttemptInput } from "./schemas.js";

export const DAILY_GOAL_COUNT = 5;
export const DAILY_GOAL_BONUS_XP = 25;

// A simple TypeScript interface describes the shape of an object.
export interface LevelProgress {
  level: number;
  xpInCurrentLevel: number;
  xpForNextLevel: number;
  totalXp: number;
}

/**
 * Calculates XP earned from a single puzzle attempt.
 * Rules are defined in docs/specs/xp-and-streaks.md.
 */
export function calculateXp(
  attempt: Pick<PuzzleAttemptInput, "solved" | "mistakes" | "usedHint">
): number {
  if (!attempt.solved) {
    return 0;
  }

  if (attempt.usedHint) {
    return 6;
  }

  if (attempt.mistakes > 0) {
    return 12;
  }

  return 20;
}

/**
 * Converts a player's total XP into their current level and progress bar numbers.
 * Level n -> n+1 requires n * 100 XP.
 */
export function getLevelProgress(rawTotalXp: number): LevelProgress {
  const totalXp = Math.max(0, Math.floor(rawTotalXp));

  let level = 1;
  let remainingXp = totalXp;
  let xpForNextLevel = level * 100;

  while (remainingXp >= xpForNextLevel) {
    remainingXp -= xpForNextLevel;
    level += 1;
    xpForNextLevel = level * 100;
  }

  return {
    level,
    xpInCurrentLevel: remainingXp,
    xpForNextLevel,
    totalXp,
  };
}
