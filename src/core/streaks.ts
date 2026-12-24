export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastSolvedDate: string | null; // Format: "YYYY-MM-DD"
}

export interface StreakUpdateResult extends StreakState {
  didIncrement: boolean;
}

/**
 * Returns the difference in whole calendar days: (dateB - dateA).
 * Expects "YYYY-MM-DD" strings so timezone math stays simple and predictable.
 */
function getDayDifference(dateA: string, dateB: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const utcA = Date.parse(`${dateA}T00:00:00Z`);
  const utcB = Date.parse(`${dateB}T00:00:00Z`);
  return Math.round((utcB - utcA) / msPerDay);
}

/**
 * Updates a player's daily streak after solving a puzzle on `today` ("YYYY-MM-DD").
 */
export function updateStreak(
  state: StreakState,
  today: string
): StreakUpdateResult {
  // First ever solved puzzle
  if (state.lastSolvedDate === null) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(state.longestStreak, 1),
      lastSolvedDate: today,
      didIncrement: true,
    };
  }

  const daysPassed = getDayDifference(state.lastSolvedDate, today);

  // Backwards date (clock/timezone shift) — safe no-op
  if (daysPassed < 0) {
    return {
      ...state,
      didIncrement: false,
    };
  }

  // Already solved at least one puzzle today
  if (daysPassed === 0) {
    return {
      ...state,
      didIncrement: false,
    };
  }

  // Consecutive day!
  if (daysPassed === 1) {
    const newStreak = state.currentStreak + 1;
    return {
      currentStreak: newStreak,
      longestStreak: Math.max(state.longestStreak, newStreak),
      lastSolvedDate: today,
      didIncrement: true,
    };
  }

  // Missed one or more days — reset streak to 1
  return {
    currentStreak: 1,
    longestStreak: Math.max(state.longestStreak, 1),
    lastSolvedDate: today,
    didIncrement: true,
  };
}
