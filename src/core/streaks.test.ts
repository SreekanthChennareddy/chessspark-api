import { describe, it, expect } from "vitest";
import { updateStreak } from "./streaks.js";

describe("updateStreak", () => {
  it("starts streak at 1 on the first ever solve", () => {
    const result = updateStreak(
      { currentStreak: 0, longestStreak: 0, lastSolvedDate: null },
      "2026-12-24"
    );
    expect(result).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastSolvedDate: "2026-12-24",
      didIncrement: true,
    });
  });

  it("does not increment when solving again on the same day", () => {
    const result = updateStreak(
      { currentStreak: 3, longestStreak: 5, lastSolvedDate: "2026-12-24" },
      "2026-12-24"
    );
    expect(result).toEqual({
      currentStreak: 3,
      longestStreak: 5,
      lastSolvedDate: "2026-12-24",
      didIncrement: false,
    });
  });

  it("increments streak on consecutive day and updates longestStreak", () => {
    const result = updateStreak(
      { currentStreak: 5, longestStreak: 5, lastSolvedDate: "2026-12-24" },
      "2026-12-25"
    );
    expect(result).toEqual({
      currentStreak: 6,
      longestStreak: 6,
      lastSolvedDate: "2026-12-25",
      didIncrement: true,
    });
  });

  it("resets streak to 1 after missing a day, preserving longestStreak", () => {
    const result = updateStreak(
      { currentStreak: 4, longestStreak: 10, lastSolvedDate: "2026-12-20" },
      "2026-12-24"
    );
    expect(result).toEqual({
      currentStreak: 1,
      longestStreak: 10,
      lastSolvedDate: "2026-12-24",
      didIncrement: true,
    });
  });

  it("does nothing if today is earlier than lastSolvedDate", () => {
    const result = updateStreak(
      { currentStreak: 4, longestStreak: 10, lastSolvedDate: "2026-12-25" },
      "2026-12-24"
    );
    expect(result).toEqual({
      currentStreak: 4,
      longestStreak: 10,
      lastSolvedDate: "2026-12-25",
      didIncrement: false,
    });
  });
});
