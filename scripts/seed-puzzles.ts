import "dotenv/config";
import { prisma } from "../src/db.js";

/**
 * Starter puzzles so you can test the API & mobile app immediately
 * before importing the full Lichess CC0 CSV.
 * Safe to re-run: uses `upsert` so duplicates are skipped/updated.
 */
const STARTER_PUZZLES = [
  {
    id: "demo-fools-mate",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/6P1/8/PPPPPP1P/RNBQKBNR w KQkq - 0 2",
    moves: ["f2f3", "d8h4"],
    rating: 400,
    popularity: 100,
    themes: ["mateIn1", "short", "oneMove"],
    openingTags: "Grob Opening",
  },
  {
    id: "demo-scholars-mate",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
    moves: ["g8f6", "h5f7"],
    rating: 500,
    popularity: 99,
    themes: ["mateIn1", "short", "opening"],
    openingTags: "Bishop's Opening",
  },
  {
    id: "demo-back-rank-mate",
    fen: "6k1/p4ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1",
    moves: ["a7a6", "d1d8"],
    rating: 750,
    popularity: 98,
    themes: ["backRankMate", "mateIn1", "endgame"],
    openingTags: null,
  },
  {
    id: "demo-royal-fork",
    fen: "r3k3/8/8/3N4/8/8/8/4K3 b - - 0 1",
    moves: ["a8a7", "d5c7"],
    rating: 900,
    popularity: 96,
    themes: ["fork", "endgame", "short"],
    openingTags: null,
  },
  {
    id: "demo-wayward-queen",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
    moves: ["h7h6", "f3f7"],
    rating: 650,
    popularity: 97,
    themes: ["mateIn1", "opening", "short"],
    openingTags: "Wayward Queen Attack",
  },
];

async function main(): Promise<void> {
  console.log(`Seeding ${STARTER_PUZZLES.length} starter puzzles...`);

  for (const puzzle of STARTER_PUZZLES) {
    await prisma.puzzle.upsert({
      where: { id: puzzle.id },
      update: puzzle,
      create: puzzle,
    });
  }

  console.log("Done! Starter puzzles are in PostgreSQL.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
