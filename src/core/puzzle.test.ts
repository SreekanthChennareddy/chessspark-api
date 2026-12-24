import { describe, it, expect } from "vitest";
import { Chess } from "chess.js";
import { checkPuzzleMove } from "./puzzle.js";

describe("checkPuzzleMove", () => {
  // Mate-in-1 (Fool's Mate): after f2f3 blunder, Black plays d8h4#
  const foolsMateSetup = new Chess(
    "rnbqkbnr/pppp1ppp/8/4p3/6P1/8/PPPPPP1P/RNBQKBNR w KQkq - 0 2"
  );
  foolsMateSetup.move({ from: "f2", to: "f3" });
  const foolsMateFen = foolsMateSetup.fen();

  it("marks puzzle as solved when the final expected move is played", () => {
    const result = checkPuzzleMove({
      fen: foolsMateFen,
      attemptedUci: "d8h4",
      expectedUci: "d8h4",
    });

    expect(result.status).toBe("solved");
    if (result.status === "solved") {
      expect(result.replyUci).toBeNull();
      expect(new Chess(result.fenAfterMove).isCheckmate()).toBe(true);
    }
  });

  it("returns 'correct' with the forced opponent reply for multi-move puzzles", () => {
    const afterSetup = new Chess();
    afterSetup.move({ from: "e2", to: "e4" });

    const result = checkPuzzleMove({
      fen: afterSetup.fen(),
      attemptedUci: "e7e5",
      expectedUci: "e7e5",
      nextReplyUci: "g1f3",
    });

    expect(result.status).toBe("correct");
    if (result.status === "correct") {
      expect(result.replyUci).toBe("g1f3");
    }
  });

  it("returns 'wrong' for a legal move that does not match the solution", () => {
    const result = checkPuzzleMove({
      fen: foolsMateFen,
      attemptedUci: "a7a6",
      expectedUci: "d8h4",
    });

    expect(result).toEqual({ status: "wrong" });
  });

  it("returns 'illegal' for an illegal move", () => {
    const result = checkPuzzleMove({
      fen: foolsMateFen,
      attemptedUci: "d8e1",
      expectedUci: "d8h4",
    });

    expect(result).toEqual({ status: "illegal" });
  });
});
