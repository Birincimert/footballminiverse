/**
 * Comprehensive Gameplay Loop, Line Completion & Scoring Test Suite
 * Football Tic-Tac-Toe Feature
 */

import { describe, expect, it } from "vitest";
import {
  calculateTicTacToeStats,
  checkPlayerEligibleForCell,
  evaluateBoardState,
  evaluateCompletedLines,
  isBoardFullyClaimed,
  type CandidatePlayerDto,
  type GridCell,
} from "../../features/games/football-tic-tac-toe";
import { TicTacToeGenerator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import { TicTacToeValidator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-validator";
import { TicTacToeHintProvider } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-hint-provider";

// Helper fixtures
const mockPlayerRealMadridBrazil: CandidatePlayerDto = {
  id: "p-vinicius",
  fullName: "Vinicius Junior",
  displayName: "Vini Jr.",
  slug: "vinicius-junior",
  nationality: {
    id: "nat-brazil",
    name: "Brazil",
    code: "BR",
    flagEmoji: "🇧🇷",
  },
  positionCategory: "Forward",
  specificPosition: "Left Winger",
  clubsPlayedFor: ["real-madrid", "flamengo"],
};

const mockPlayerBarcelonaBrazil: CandidatePlayerDto = {
  id: "p-raphinha",
  fullName: "Raphael Dias Belloli",
  displayName: "Raphinha",
  slug: "raphinha",
  nationality: {
    id: "nat-brazil",
    name: "Brazil",
    code: "BR",
    flagEmoji: "🇧🇷",
  },
  positionCategory: "Forward",
  specificPosition: "Right Winger",
  clubsPlayedFor: ["fc-barcelona", "leeds-united", "stade-rennais"],
};

const mockPlayerRealMadridFrance: CandidatePlayerDto = {
  id: "p-mbappe",
  fullName: "Kylian Mbappé",
  displayName: "K. Mbappé",
  slug: "kylian-mbappe",
  nationality: {
    id: "nat-france",
    name: "France",
    code: "FR",
    flagEmoji: "🇫🇷",
  },
  positionCategory: "Forward",
  specificPosition: "Centre-Forward",
  clubsPlayedFor: ["real-madrid", "paris-saint-germain", "as-monaco"],
};

const mockPlayerArsenalFrance: CandidatePlayerDto = {
  id: "p-saliba",
  fullName: "William Saliba",
  displayName: "W. Saliba",
  slug: "william-saliba",
  nationality: {
    id: "nat-france",
    name: "France",
    code: "FR",
    flagEmoji: "🇫🇷",
  },
  positionCategory: "Defender",
  specificPosition: "Centre-Back",
  clubsPlayedFor: ["arsenal-fc", "olympique-marseille", "ogc-nice"],
};

function createEmpty3x3Grid(): GridCell[][] {
  const rowCriteria = [
    { id: "row-0", type: "CLUB" as const, label: "Real Madrid", value: "real-madrid" },
    { id: "row-1", type: "CLUB" as const, label: "FC Barcelona", value: "fc-barcelona" },
    { id: "row-2", type: "CLUB" as const, label: "Arsenal FC", value: "arsenal-fc" },
  ];

  const colCriteria = [
    { id: "col-0", type: "NATIONALITY" as const, label: "Brazil", value: "Brazil" },
    { id: "col-1", type: "NATIONALITY" as const, label: "France", value: "France" },
    { id: "col-2", type: "CLUB" as const, label: "Chelsea FC", value: "chelsea-fc" },
  ];

  const grid: GridCell[][] = [];
  for (let r = 0; r < 3; r++) {
    const row: GridCell[] = [];
    for (let c = 0; c < 3; c++) {
      row.push({
        row: r,
        col: c,
        rowCriterion: rowCriteria[r],
        colCriterion: colCriteria[c],
        occupiedBy: null,
        status: "EMPTY",
      });
    }
    grid.push(row);
  }
  return grid;
}

describe("Football Tic-Tac-Toe — Gameplay System", () => {
  describe("1. Board State & Line Evaluation", () => {
    it("detects empty board has 0 completed lines and is not fully claimed", () => {
      const grid = createEmpty3x3Grid();
      const result = evaluateBoardState(grid);
      expect(result.completedLines).toBe(0);
      expect(result.isFullyClaimed).toBe(false);
      expect(result.claimedCount).toBe(0);
      expect(isBoardFullyClaimed(grid)).toBe(false);
    });

    it("detects horizontal row completion (row_0)", () => {
      const grid = createEmpty3x3Grid();
      grid[0][0].occupiedBy = mockPlayerRealMadridBrazil;
      grid[0][1].occupiedBy = mockPlayerRealMadridFrance;
      grid[0][2].occupiedBy = { ...mockPlayerRealMadridBrazil, id: "p-rodrygo" };

      const lines = evaluateCompletedLines(grid);
      expect(lines).toContain("row_0");
      expect(lines.length).toBe(1);

      const state = evaluateBoardState(grid);
      expect(state.completedLines).toBe(1);
      expect(state.claimedCount).toBe(3);
    });

    it("detects vertical column completion (col_1)", () => {
      const grid = createEmpty3x3Grid();
      grid[0][1].occupiedBy = mockPlayerRealMadridFrance;
      grid[1][1].occupiedBy = { ...mockPlayerArsenalFrance, id: "p-kounde" };
      grid[2][1].occupiedBy = mockPlayerArsenalFrance;

      const lines = evaluateCompletedLines(grid);
      expect(lines).toContain("col_1");
      expect(lines.length).toBe(1);
    });

    it("detects diagonal line completions (main diagonal and anti diagonal)", () => {
      const gridMain = createEmpty3x3Grid();
      gridMain[0][0].occupiedBy = mockPlayerRealMadridBrazil;
      gridMain[1][1].occupiedBy = mockPlayerArsenalFrance;
      gridMain[2][2].occupiedBy = mockPlayerRealMadridFrance;

      expect(evaluateCompletedLines(gridMain)).toContain("diag_main");

      const gridAnti = createEmpty3x3Grid();
      gridAnti[0][2].occupiedBy = mockPlayerRealMadridFrance;
      gridAnti[1][1].occupiedBy = mockPlayerArsenalFrance;
      gridAnti[2][0].occupiedBy = mockPlayerBarcelonaBrazil;

      expect(evaluateCompletedLines(gridAnti)).toContain("diag_anti");
    });

    it("detects full 9-cell board completion with all lines evaluated", () => {
      const grid = createEmpty3x3Grid();
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          grid[r][c].occupiedBy = {
            ...mockPlayerRealMadridBrazil,
            id: `p-${r}-${c}`,
          };
        }
      }

      const state = evaluateBoardState(grid);
      expect(state.isFullyClaimed).toBe(true);
      expect(state.claimedCount).toBe(9);
      expect(state.completedLines).toBe(8); // 3 rows + 3 cols + 2 diags = 8 lines
      expect(isBoardFullyClaimed(grid)).toBe(true);
    });
  });

  describe("2. Domain Eligibility & Validation Rules", () => {
    it("validates player meeting both row (Real Madrid) and col (Brazil) criteria", () => {
      const grid = createEmpty3x3Grid();
      const cell = grid[0][0]; // Real Madrid x Brazil

      const result = checkPlayerEligibleForCell(mockPlayerRealMadridBrazil, cell);
      expect(result.isEligible).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it("rejects player failing row criterion", () => {
      const grid = createEmpty3x3Grid();
      const cell = grid[0][0]; // Real Madrid x Brazil

      // Raphinha played for Barcelona, not Real Madrid
      const result = checkPlayerEligibleForCell(mockPlayerBarcelonaBrazil, cell);
      expect(result.isEligible).toBe(false);
      expect(result.reason).toContain("does not satisfy Real Madrid");
    });

    it("rejects player failing column criterion", () => {
      const grid = createEmpty3x3Grid();
      const cell = grid[0][0]; // Real Madrid x Brazil

      // Mbappé is French, not Brazilian
      const result = checkPlayerEligibleForCell(mockPlayerRealMadridFrance, cell);
      expect(result.isEligible).toBe(false);
      expect(result.reason).toContain("does not satisfy Brazil");
    });

    it("rejects player failing both criteria", () => {
      const grid = createEmpty3x3Grid();
      const cell = grid[0][0]; // Real Madrid x Brazil

      // Saliba is French and plays for Arsenal
      const result = checkPlayerEligibleForCell(mockPlayerArsenalFrance, cell);
      expect(result.isEligible).toBe(false);
      expect(result.reason).toContain("does not match either");
    });

    it("rejects placing player in already occupied cell", () => {
      const grid = createEmpty3x3Grid();
      grid[0][0].occupiedBy = mockPlayerRealMadridBrazil;

      const result = checkPlayerEligibleForCell(mockPlayerRealMadridBrazil, grid[0][0]);
      expect(result.isEligible).toBe(false);
      expect(result.reason).toContain("already claimed");
    });
  });

  describe("3. Authoritative Move Validator", () => {
    const validator = new TicTacToeValidator();

    it("accepts valid move and computes updated board and stats", async () => {
      const grid = createEmpty3x3Grid();

      const answer = {
        questionId: "test-q",
        timestamp: Date.now(),
        payload: {
          row: 0,
          col: 0,
          player: mockPlayerRealMadridBrazil,
          currentGrid: grid,
        },
      };

      const result = await validator.validate(answer);
      expect(result.isValid).toBe(true);
      expect(result.updatedGrid).toBeDefined();
      expect(result.updatedGrid![0][0].occupiedBy?.id).toBe("p-vinicius");
      expect(result.updatedStats?.correctMoves).toBe(1);
      expect(result.updatedStats?.incorrectMoves).toBe(0);
      expect(result.isGameOver).toBe(false);
    });

    it("strictly prevents duplicate player usage on the same board", async () => {
      const grid = createEmpty3x3Grid();
      grid[0][0].occupiedBy = mockPlayerRealMadridBrazil; // Vini is at (0,0)

      // Try placing Vini at (0,2) [Real Madrid x Forward]
      const answer = {
        questionId: "test-q",
        timestamp: Date.now(),
        payload: {
          row: 0,
          col: 2,
          player: mockPlayerRealMadridBrazil,
          currentGrid: grid,
        },
      };

      const result = await validator.validate(answer);
      expect(result.isValid).toBe(false);
      expect(result.isDuplicate).toBe(true);
      expect(result.message).toContain("already placed on the board");
    });

    it("rejects out-of-boundary coordinates", async () => {
      const grid = createEmpty3x3Grid();
      const answer = {
        questionId: "test-q",
        timestamp: Date.now(),
        payload: {
          row: 5,
          col: -1,
          player: mockPlayerRealMadridBrazil,
          currentGrid: grid,
        },
      };

      const result = await validator.validate(answer);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("Invalid cell coordinates");
    });
  });

  describe("4. Scoring Engine & Penalty Calculation", () => {
    it("computes accurate score breakdown with line bonuses and perfect accuracy", () => {
      const stats = calculateTicTacToeStats({
        correctMoves: 9,
        incorrectMoves: 0,
        completedLines: 8,
        claimedCount: 9,
        difficulty: "hard",
      });

      expect(stats.accuracy).toBe(100);
      expect(stats.totalAttempts).toBe(9);
      expect(stats.correctMoves).toBe(9);
      expect(stats.incorrectMoves).toBe(0);
      expect(stats.score.baseScore).toBe(2900); // 900 base + 2000 line bonus
      expect(stats.score.accuracyBonus).toBe(580); // 20% of 2900 for 100% accuracy
      expect(stats.score.totalScore).toBe(6960); // (2900 + 580) * 2.0 (hard multiplier)
    });

    it("penalizes mistakes by reducing accuracy percentage", () => {
      const stats = calculateTicTacToeStats({
        correctMoves: 9,
        incorrectMoves: 3,
        completedLines: 8,
        claimedCount: 9,
        difficulty: "medium",
      });

      // 9 / 12 = 75%
      expect(stats.accuracy).toBe(75);
      expect(stats.totalAttempts).toBe(12);
    });

    it("applies hint penalties when hints are used", () => {
      const noHintStats = calculateTicTacToeStats({
        correctMoves: 5,
        incorrectMoves: 0,
        completedLines: 1,
        claimedCount: 5,
        difficulty: "medium",
        hintsUsed: 0,
      });

      const hintStats = calculateTicTacToeStats({
        correctMoves: 5,
        incorrectMoves: 0,
        completedLines: 1,
        claimedCount: 5,
        difficulty: "medium",
        hintsUsed: 2,
      });

      expect(hintStats.score.hintPenalty).toBe(100); // 2 * 50
      expect(hintStats.score.totalScore).toBeLessThan(noHintStats.score.totalScore);
    });
  });

  describe("5. Seeded Deterministic Generation", () => {
    const generator = new TicTacToeGenerator();

    it("generates identical board layout for identical seed", async () => {
      const seed = "daily_challenge_2026_08_17";
      const q1 = await generator.generate({ seed, difficulty: "medium", mode: "daily" }, { skipCandidateValidation: true });
      const q2 = await generator.generate({ seed, difficulty: "medium", mode: "daily" }, { skipCandidateValidation: true });

      expect(q1.content.id).toBe(q2.content.id);
      expect(q1.content.rowCriteria.map((c) => c.value)).toEqual(q2.content.rowCriteria.map((c) => c.value));
      expect(q1.content.colCriteria.map((c) => c.value)).toEqual(q2.content.colCriteria.map((c) => c.value));
    });

    it("generates different boards for different seeds", async () => {
      const q1 = await generator.generate({ seed: "seed_alpha", difficulty: "medium", mode: "single-player" }, { skipCandidateValidation: true });
      const q2 = await generator.generate({ seed: "seed_beta", difficulty: "medium", mode: "single-player" }, { skipCandidateValidation: true });

      expect(q1.content.id).not.toBe(q2.content.id);
    });
  });

  describe("6. Progressive Hint Provider", () => {
    const hintProvider = new TicTacToeHintProvider();
    const cell: GridCell = {
      row: 0,
      col: 0,
      rowCriterion: { id: "c1", type: "CLUB", label: "Real Madrid", value: "real-madrid" },
      colCriterion: { id: "c2", type: "NATIONALITY", label: "Brazil", value: "Brazil", badgeIcon: "🇧🇷" },
      occupiedBy: null,
      status: "EMPTY",
    };

    it("generates progressive clues for Level 1, 2, and 3", async () => {
      const hint1 = await hintProvider.generateHint(cell, 1);
      expect(hint1).toBeDefined();
      expect(hint1!.level).toBe(1);
      expect(hint1!.data.clue).toContain("Brazil");

      const hint2 = await hintProvider.generateHint(cell, 2);
      expect(hint2).toBeDefined();
      expect(hint2!.level).toBe(2);
      expect(hint2!.data.clue).toBeDefined();

      const hint3 = await hintProvider.generateHint(cell, 3);
      expect(hint3).toBeDefined();
      expect(hint3!.level).toBe(3);
      expect(hint3!.data.clue).toBeDefined();
    });
  });
});
