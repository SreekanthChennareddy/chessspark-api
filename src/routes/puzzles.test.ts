import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import type { Puzzle } from "../core/schemas.js";

const samplePuzzle: Puzzle = {
  id: "demo-fools-mate",
  fen: "rnbqkbnr/pppp1ppp/8/4p3/6P1/8/PPPPPP1P/RNBQKBNR w KQkq - 0 2",
  moves: ["f2f3", "d8h4"],
  rating: 400,
  popularity: 100,
  themes: ["mateIn1", "short"],
};

describe("GET /puzzles/next", () => {
  it("returns 200 with a puzzle using default rating 800", async () => {
    const findNextPuzzle = vi.fn().mockResolvedValue(samplePuzzle);
    const app = createApp({
      checkDb: async () => true,
      findNextPuzzle,
    });

    const response = await request(app).get("/puzzles/next");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ puzzle: samplePuzzle });
    expect(findNextPuzzle).toHaveBeenCalledWith({ rating: 800 });
  });

  it("passes parsed rating, theme, and excludeId query params", async () => {
    const findNextPuzzle = vi.fn().mockResolvedValue(samplePuzzle);
    const app = createApp({
      checkDb: async () => true,
      findNextPuzzle,
    });

    const response = await request(app).get(
      "/puzzles/next?rating=950&theme=fork&excludeId=demo-fools-mate"
    );

    expect(response.status).toBe(200);
    expect(findNextPuzzle).toHaveBeenCalledWith({
      rating: 950,
      theme: "fork",
      excludeId: "demo-fools-mate",
    });
  });

  it("returns 400 for invalid rating query param", async () => {
    const app = createApp({
      checkDb: async () => true,
      findNextPuzzle: async () => samplePuzzle,
    });

    const response = await request(app).get("/puzzles/next?rating=abc");

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid query parameters");
  });

  it("returns 404 when no matching puzzle is found", async () => {
    const app = createApp({
      checkDb: async () => true,
      findNextPuzzle: async () => null,
    });

    const response = await request(app).get("/puzzles/next?theme=nonexistent");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "No matching puzzle found" });
  });
});
