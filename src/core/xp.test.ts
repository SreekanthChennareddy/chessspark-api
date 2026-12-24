import { describe, it, expect } from "vitest";
import { calculateXp, getLevelProgress } from "./xp.js";

describe("calculateXp", () => {
  it("gives 0 XP when the puzzle is not solved", () => {
    expect(calculateXp({ solved: false, mistakes: 0, usedHint: false })).toBe(0);
    expect(calculateXp({ solved: false, mistakes: 3, usedHint: true })).toBe(0);
  });

  it("gives 20 XP for a clean solve (no mistakes, no hint)", () => {
    expect(calculateXp({ solved: true, mistakes: 0, usedHint: false })).toBe(20);
  });

  it("gives 12 XP when solved with mistakes but no hint", () => {
    expect(calculateXp({ solved: true, mistakes: 1, usedHint: false })).toBe(12);
    expect(calculateXp({ solved: true, mistakes: 4, usedHint: false })).toBe(12);
  });

  it("gives 6 XP when a hint was used (even with mistakes)", () => {
    expect(calculateXp({ solved: true, mistakes: 0, usedHint: true })).toBe(6);
    expect(calculateXp({ solved: true, mistakes: 2, usedHint: true })).toBe(6);
  });
});

describe("getLevelProgress", () => {
  it("starts at level 1 with 0 XP", () => {
    expect(getLevelProgress(0)).toEqual({
      level: 1,
      xpInCurrentLevel: 0,
      xpForNextLevel: 100,
      totalXp: 0,
    });
  });

  it("clamps negative XP to 0", () => {
    expect(getLevelProgress(-50).level).toBe(1);
    expect(getLevelProgress(-50).totalXp).toBe(0);
  });

  it("advances to level 2 at exactly 100 XP", () => {
    expect(getLevelProgress(100)).toEqual({
      level: 2,
      xpInCurrentLevel: 0,
      xpForNextLevel: 200,
      totalXp: 100,
    });
  });

  it("advances to level 3 at 300 XP and tracks partial progress", () => {
    expect(getLevelProgress(350)).toEqual({
      level: 3,
      xpInCurrentLevel: 50,
      xpForNextLevel: 300,
      totalXp: 350,
    });
  });
});
