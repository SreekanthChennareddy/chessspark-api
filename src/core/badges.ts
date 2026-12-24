export interface BadgeDefinition {
  code: string;
  title: string;
  description: string;
  iconName: string;
  ruleConfig: Record<string, number | string>;
}

export interface BadgeStats {
  totalSolved: number;
  currentStreak: number;
  forkSolved: number;
  cleanStreak: number; // Consecutive solved puzzles with 0 mistakes and no hint
}

export const STARTER_BADGES: BadgeDefinition[] = [
  {
    code: "first_spark",
    title: "First Spark",
    description: "Solve your first puzzle",
    iconName: "⚡",
    ruleConfig: { type: "totalSolved", count: 1 },
  },
  {
    code: "warming_up",
    title: "Warming Up",
    description: "Solve 10 puzzles",
    iconName: "🔥",
    ruleConfig: { type: "totalSolved", count: 10 },
  },
  {
    code: "tactic_hunter",
    title: "Tactic Hunter",
    description: "Solve 50 puzzles",
    iconName: "🎯",
    ruleConfig: { type: "totalSolved", count: 50 },
  },
  {
    code: "century_club",
    title: "Century Club",
    description: "Solve 100 puzzles",
    iconName: "💯",
    ruleConfig: { type: "totalSolved", count: 100 },
  },
  {
    code: "streak_3",
    title: "3-Day Flame",
    description: "Reach a 3-day streak",
    iconName: "🕯️",
    ruleConfig: { type: "streak", days: 3 },
  },
  {
    code: "streak_7",
    title: "Week Warrior",
    description: "Reach a 7-day streak",
    iconName: "🏆",
    ruleConfig: { type: "streak", days: 7 },
  },
  {
    code: "fork_master",
    title: "Fork Master",
    description: "Solve 15 fork puzzles",
    iconName: "🍴",
    ruleConfig: { type: "themeSolved", theme: "fork", count: 15 },
  },
  {
    code: "sharp_mind",
    title: "Sharp Mind",
    description: "Solve 5 puzzles in a row with no hints or mistakes",
    iconName: "🧠",
    ruleConfig: { type: "cleanStreak", count: 5 },
  },
];

/**
 * Simple rating change per puzzle attempt (MVP).
 */
export function calculateRatingDelta(params: {
  userRating: number;
  puzzleRating: number;
  solved: boolean;
  mistakes: number;
  usedHint: boolean;
}): number {
  if (!params.solved) {
    return -6;
  }

  if (params.mistakes > 0 || params.usedHint) {
    return 4;
  }

  if (params.puzzleRating > params.userRating + 100) {
    return 16;
  }

  return 12;
}

/**
 * Returns starter badges that the player qualifies for and has not earned yet.
 */
export function getNewlyUnlockedBadges(
  stats: BadgeStats,
  alreadyEarnedCodes: string[]
): BadgeDefinition[] {
  const earnedSet = new Set(alreadyEarnedCodes);

  return STARTER_BADGES.filter((badge) => {
    if (earnedSet.has(badge.code)) {
      return false;
    }

    switch (badge.code) {
      case "first_spark":
        return stats.totalSolved >= 1;
      case "warming_up":
        return stats.totalSolved >= 10;
      case "tactic_hunter":
        return stats.totalSolved >= 50;
      case "century_club":
        return stats.totalSolved >= 100;
      case "streak_3":
        return stats.currentStreak >= 3;
      case "streak_7":
        return stats.currentStreak >= 7;
      case "fork_master":
        return stats.forkSolved >= 15;
      case "sharp_mind":
        return stats.cleanStreak >= 5;
      default:
        return false;
    }
  });
}
