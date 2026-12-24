import "dotenv/config";
import fs from "node:fs";
import readline from "node:readline";
import { prisma } from "../src/db.js";

/**
 * Streams a Lichess Open Puzzle CSV file into PostgreSQL.
 *
 * Usage:
 *   npm run import:lichess -- path/to/lichess_db_puzzle.csv [maxCount]
 *
 * Default filter: popularity >= 85, nbPlays >= 100, rating 400..2400.
 */
const DEFAULT_MAX_PUZZLES = 20000;
const BATCH_SIZE = 500;
const MIN_POPULARITY = 85;
const MIN_PLAYS = 100;
const MIN_RATING = 400;
const MAX_RATING = 2400;

interface PuzzleRow {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  popularity: number;
  themes: string[];
  openingTags: string | null;
}

function parseLichessLine(line: string): PuzzleRow | null {
  // Columns: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
  const cols = line.split(",");
  if (cols.length < 8) return null;

  const id = cols[0];
  const fen = cols[1];
  const moves = cols[2].trim().split(" ").filter(Boolean);
  const rating = Number(cols[3]);
  const popularity = Number(cols[5]);
  const nbPlays = Number(cols[6]);
  const themes = cols[7].trim().split(" ").filter(Boolean);
  const openingTags = cols[9] ? cols[9].trim() : null;

  if (!id || !fen || moves.length < 2) return null;
  if (Number.isNaN(rating) || rating < MIN_RATING || rating > MAX_RATING) return null;
  if (Number.isNaN(popularity) || popularity < MIN_POPULARITY) return null;
  if (Number.isNaN(nbPlays) || nbPlays < MIN_PLAYS) return null;

  return { id, fen, moves, rating, popularity, themes, openingTags };
}

async function main(): Promise<void> {
  const filePath = process.argv[2];
  const maxPuzzles = Number(process.argv[3]) || DEFAULT_MAX_PUZZLES;

  if (!filePath || !fs.existsSync(filePath)) {
    console.error("Usage: npm run import:lichess -- <path-to-lichess_db_puzzle.csv> [maxCount]");
    process.exit(1);
  }

  const stream = fs.createReadStream(filePath, { encoding: "utf-8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let isHeader = true;
  let imported = 0;
  let batch: PuzzleRow[] = [];

  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const row = parseLichessLine(line);
    if (!row) continue;

    batch.push(row);

    if (batch.length >= BATCH_SIZE) {
      await prisma.puzzle.createMany({ data: batch, skipDuplicates: true });
      imported += batch.length;
      batch = [];
      console.log(`Imported ${imported} puzzles...`);
    }

    if (imported >= maxPuzzles) {
      break;
    }
  }

  if (batch.length > 0 && imported < maxPuzzles) {
    await prisma.puzzle.createMany({ data: batch, skipDuplicates: true });
    imported += batch.length;
  }

  console.log(`Done! Imported ${imported} puzzles into PostgreSQL.`);
}

main()
  .catch((error) => {
    console.error("Import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
