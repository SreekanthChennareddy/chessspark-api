import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import type {
  BadgeStatus,
  PlayerProfile,
  SubmitAttemptResult,
} from "../services/playerService.js";

const mockProfile: PlayerProfile = {
  id: "user-1",
  displayName: "ChessSpark Player",
  puzzleRating: 812,
  xp: 20,
  level: 1,
  levelProgress: {
    level: 1,
    xpInCurrentLevel: 20,
    xpForNextLevel: 100,
    totalXp: 20,
  },
  currentStreak: 1,
  longestStreak: 1,
  lastSolvedDate: "2026-12-24",
  solvedCount: 1,
  earnedBadgeCodes: ["first_spark"],
  isPro: false,
  adsEnabled: false,
};

const mockAttemptResult: SubmitAttemptResult = {
  xpEarned: 20,
  bonusXp: 0,
  ratingDelta: 12,
  user: mockProfile,
  unlockedBadges: [
    {
      code: "first_spark",
      title: "First Spark",
      description: "Solve your first puzzle",
      iconName: "⚡",
      ruleConfig: { type: "totalSolved", count: 1 },
    },
  ],
};

describe("POST /puzzles/:id/attempt", () => {
  it("validates payload and returns updated profile + unlocked badges", async () => {
    const submitAttempt = vi.fn().mockResolvedValue(mockAttemptResult);
    const app = createApp({ submitAttempt });

    const response = await request(app)
      .post("/puzzles/demo-fools-mate/attempt")
      .send({ solved: true, mistakes: 0, usedHint: false, durationMs: 3200 });

    expect(response.status).toBe(200);
    expect(response.body.xpEarned).toBe(20);
    expect(response.body.unlockedBadges[0].code).toBe("first_spark");
    expect(submitAttempt).toHaveBeenCalledWith("demo-fools-mate", {
      solved: true,
      mistakes: 0,
      usedHint: false,
      durationMs: 3200,
    });
  });

  it("returns 400 for invalid attempt payload", async () => {
    const app = createApp({ submitAttempt: async () => mockAttemptResult });

    const response = await request(app)
      .post("/puzzles/demo-fools-mate/attempt")
      .send({ solved: "yes", mistakes: -1 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid attempt payload");
  });

  it("returns 404 when puzzle does not exist", async () => {
    const app = createApp({ submitAttempt: async () => null });

    const response = await request(app)
      .post("/puzzles/missing-id/attempt")
      .send({ solved: true, mistakes: 0, usedHint: false });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Puzzle not found" });
  });
});

describe("GET /me & GET /badges", () => {
  it("returns player profile from GET /me", async () => {
    const app = createApp({ getProfile: async () => mockProfile });
    const response = await request(app).get("/me");

    expect(response.status).toBe(200);
    expect(response.body.user.puzzleRating).toBe(812);
    expect(response.body.user.isPro).toBe(false);
    expect(response.body.user.adsEnabled).toBe(false);
  });

  it("returns badges list from GET /badges", async () => {
    const mockBadges: BadgeStatus[] = [
      {
        code: "first_spark",
        title: "First Spark",
        description: "Solve your first puzzle",
        iconName: "⚡",
        ruleConfig: { type: "totalSolved", count: 1 },
        unlocked: true,
        earnedAt: "2026-12-24T12:00:00.000Z",
      },
    ];
    const app = createApp({ getBadges: async () => mockBadges });
    const response = await request(app).get("/badges");

    expect(response.status).toBe(200);
    expect(response.body.badges[0].unlocked).toBe(true);
  });
});
