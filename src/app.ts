import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import { checkDatabaseConnection } from "./db.js";
import {
  createPuzzlesRouter,
  findNextPuzzleInDb,
  type FindNextPuzzleFn,
  type SubmitAttemptFn,
} from "./routes/puzzles.js";
import {
  getBadgesInDb,
  getPlayerProfileInDb,
  submitAttemptInDb,
  type BadgeStatus,
  type PlayerProfile,
} from "./services/playerService.js";

type DatabaseCheckFn = () => Promise<boolean>;
type GetProfileFn = () => Promise<PlayerProfile>;
type GetBadgesFn = () => Promise<BadgeStatus[]>;

// Options object lets tests inject fake handlers without needing a real PostgreSQL DB.
export interface AppOptions {
  checkDb?: DatabaseCheckFn;
  findNextPuzzle?: FindNextPuzzleFn;
  submitAttempt?: SubmitAttemptFn;
  getProfile?: GetProfileFn;
  getBadges?: GetBadgesFn;
}

export function createApp(options: AppOptions = {}): Express {
  const checkDb = options.checkDb ?? checkDatabaseConnection;
  const findNextPuzzle = options.findNextPuzzle ?? findNextPuzzleInDb;
  const submitAttempt = options.submitAttempt ?? submitAttemptInDb;
  const getProfile = options.getProfile ?? getPlayerProfileInDb;
  const getBadges = options.getBadges ?? getBadgesInDb;

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", async (_req: Request, res: Response) => {
    const isConnected = await checkDb();

    if (!isConnected) {
      res.status(503).json({
        status: "degraded",
        service: "chessspark-api",
        database: "disconnected",
      });
      return;
    }

    res.status(200).json({
      status: "ok",
      service: "chessspark-api",
      database: "connected",
    });
  });

  app.get("/me", async (_req: Request, res: Response) => {
    const user = await getProfile();
    res.status(200).json({ user });
  });

  app.get("/badges", async (_req: Request, res: Response) => {
    const badges = await getBadges();
    res.status(200).json({ badges });
  });

  app.use("/puzzles", createPuzzlesRouter(findNextPuzzle, submitAttempt));

  return app;
}
