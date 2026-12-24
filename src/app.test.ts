import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";

describe("GET /health", () => {
  it("returns 200 ok when the database is connected", async () => {
    const app = createApp({ checkDb: async () => true });
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      service: "chessspark-api",
      database: "connected",
    });
  });

  it("returns 503 degraded when the database is disconnected", async () => {
    const app = createApp({ checkDb: async () => false });
    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "degraded",
      service: "chessspark-api",
      database: "disconnected",
    });
  });
});
