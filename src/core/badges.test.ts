import { describe, it, expect } from "vitest";
import { calculateRatingDelta, getNewlyUnlockedBadges } from "./badges.js";

describe("calculateRatingDelta", () => {
  it("gives +12 for a clean solve at similar rating", () => {
    expect(
      calculateRatingDelta({
        userRating: 800,
        puzzleRating: 850,
        solved: true,
        mistakes: 0,
        usedHint: false,
      })
    ).toBe(12);
  });

  it("gives +16 for a clean solve on a much harder puzzle", () => {
    expect(
      calculateRatingDelta({
        userRating: 800,
        puzzleRating: 950,
        solved: true,
        mistakes: 0,
        usedHint: false,
      })
    ).toBe(16);
  });

  it("gives +4 when solved with mistakes or hints", () => {
    expect(
      calculateRatingDelta({
        userRating: 800,
        puzzleRating: 950,
        solved: true,
        mistakes: 1,
        usedHint: false,
      })
    ).toBe(4);
    expect(
      calculateRatingDelta({
        userRating: 800,
        puzzleRating: 950,
        solved: true,
        mistakes: 0,
        usedHint: true,
      })
    ).toBe(4);
  });

  it("gives -6 when unsolved", () => {
    expect(
      calculateRatingDelta({
        userRating: 800,
        puzzleRating: 800,
        solved: false,
        mistakes: 2,
        usedHint: false,
      })
    ).toBe(-6);
  });
});

describe("getNewlyUnlockedBadges", () => {
  it("unlocks First Spark on the first solved puzzle", () => {
    const unlocked = getNewlyUnlockedBadges(
      { totalSolved: 1, currentStreak: 1, forkSolved: 0, cleanStreak: 1 },
      []
    );
    expect(unlocked.map((b) => b.code)).toEqual(["first_spark"]);
  });

  it("does not re-unlock badges already earned", () => {
    const unlocked = getNewlyUnlockedBadges(
      { totalSolved: 12, currentStreak: 3, forkSolved: 2, cleanStreak: 5 },
      ["first_spark", "warming_up", "streak_3"]
    );
    expect(unlocked.map((b) => b.code)).toEqual(["sharp_mind"]);
  });

  it("unlocks Fork Master at 15 fork solves", () => {
    const unlocked = getNewlyUnlockedBadges(
      { totalSolved: 20, currentStreak: 1, forkSolved: 15, cleanStreak: 0 },
      ["first_spark", "warming_up"]
    );
    expect(unlocked.map((b) => b.code)).toEqual(["fork_master"]);
  });
});
