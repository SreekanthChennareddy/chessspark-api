import { Chess } from "chess.js";

// A union type lists the exact possible shapes a result can have.
export type MoveCheckResult =
  | { status: "illegal" }
  | { status: "wrong" }
  | { status: "correct"; replyUci: string; fenAfterMove: string }
  | { status: "solved"; replyUci: null; fenAfterMove: string };

/**
 * Splits a UCI move string like "e2e4" or "e7e8q" into chess.js move object parts.
 */
export function parseUciMove(uci: string): {
  from: string;
  to: string;
  promotion?: string;
} {
  const normalized = uci.trim().toLowerCase();
  const from = normalized.slice(0, 2);
  const to = normalized.slice(2, 4);
  const promotion = normalized.length >= 5 ? normalized[4] : undefined;

  return { from, to, promotion };
}

/**
 * Validates a player's attempted move against the expected Lichess puzzle solution move.
 */
export function checkPuzzleMove(params: {
  fen: string;
  attemptedUci: string;
  expectedUci: string;
  nextReplyUci?: string;
}): MoveCheckResult {
  const chess = new Chess(params.fen);
  const attempted = params.attemptedUci.trim().toLowerCase();
  const expected = params.expectedUci.trim().toLowerCase();

  // Try making the move in chess.js; if it throws or returns null, it is illegal.
  let moveResult;
  try {
    moveResult = chess.move(parseUciMove(attempted));
  } catch {
    return { status: "illegal" };
  }

  if (!moveResult) {
    return { status: "illegal" };
  }

  if (attempted !== expected) {
    return { status: "wrong" };
  }

  if (params.nextReplyUci) {
    return {
      status: "correct",
      replyUci: params.nextReplyUci.trim().toLowerCase(),
      fenAfterMove: chess.fen(),
    };
  }

  return {
    status: "solved",
    replyUci: null,
    fenAfterMove: chess.fen(),
  };
}
