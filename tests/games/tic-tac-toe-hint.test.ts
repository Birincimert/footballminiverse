import { describe, expect, it } from "vitest";
import { TicTacToeHintProvider } from "../../features/games/football-tic-tac-toe";
import type { GridCell } from "../../features/games/football-tic-tac-toe";

describe("TicTacToeHintProvider (Progressive Hints)", () => {
  const provider = new TicTacToeHintProvider();

  const dummyCell: GridCell = {
    row: 0,
    col: 0,
    rowCriterion: { id: "rc-rm", type: "CLUB", label: "Real Madrid", value: "real-madrid" },
    colCriterion: { id: "cc-br", type: "NATIONALITY", label: "Brazil", value: "brazil" },
    occupiedBy: null,
    status: "EMPTY",
  };

  it("generates Level 1 hint with nationality clue", async () => {
    const hint = await provider.generateHint(dummyCell, 1);
    expect(hint).not.toBeNull();
    expect(hint?.level).toBe(1);
    expect(hint?.type).toBe("NATIONALITY");
    expect(hint?.data.revealedCategory).toBe("NATIONALITY");
    expect(hint?.data.clue).toContain("Brazil");
    expect(hint?.scorePenalty).toBeGreaterThan(0);
  });

  it("generates Level 2 hint with position / tactical clue", async () => {
    const hint = await provider.generateHint(dummyCell, 2);
    expect(hint).not.toBeNull();
    expect(hint?.level).toBe(2);
    expect(hint?.type).toBe("POSITION");
    expect(hint?.data.revealedCategory).toBe("POSITION");
    expect(hint?.scorePenalty).toBeGreaterThan(0);
  });

  it("generates Level 3 hint with era and career clue", async () => {
    const hint = await provider.generateHint(dummyCell, 3);
    expect(hint).not.toBeNull();
    expect(hint?.level).toBe(3);
    expect(hint?.type).toBe("CLUB");
    expect(hint?.data.clue).toContain("Champions League");
  });
});
