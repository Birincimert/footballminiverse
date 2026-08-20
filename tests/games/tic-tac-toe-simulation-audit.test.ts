/**
 * Deep Production Audit & Simulation Test Suite for Football Tic-Tac-Toe
 * Validates 1,000-seed generation, gameplay simulations, security hardening, and scoring constraints.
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
  type TicTacToeStats,
} from "../../features/games/football-tic-tac-toe";
import { TicTacToeGenerator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import { TicTacToeValidator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-validator";
import { DailyChallengeService } from "../../features/games/core/application/daily-challenge-service";

describe("Production Audit: Football Tic-Tac-Toe Deep Verification", () => {
  const generator = new TicTacToeGenerator();
  const validator = new TicTacToeValidator();
  const dailyService = new DailyChallengeService();

  describe("1. Board Generator Simulation across 1,000 Deterministic Seeds", () => {
    const difficulties = ["easy", "medium", "hard", "expert"] as const;

    it("simulates 1,000 seed generations verifying criteria uniqueness and 3x3 structure", async () => {
      const generatedIds = new Set<string>();

      for (let i = 1; i <= 1000; i++) {
        const difficulty = difficulties[i % difficulties.length];
        const seed = `audit_simulation_seed_${i}_${difficulty}`;

        const question = await generator.generate(
          { seed, difficulty, mode: "single-player" },
          { skipCandidateValidation: true }
        );

        const board = question.content;

        // 1. Board ID exists and is unique for distinct seeds
        expect(board.id).toBeDefined();
        expect(generatedIds.has(board.id)).toBe(false);
        generatedIds.add(board.id);

        // 2. Exactly 3 row criteria and 3 col criteria
        expect(board.rowCriteria).toHaveLength(3);
        expect(board.colCriteria).toHaveLength(3);

        // 3. Uniqueness of row criteria
        const rowVals = board.rowCriteria.map((c) => c.value);
        expect(new Set(rowVals).size).toBe(3);

        // 4. Uniqueness of col criteria
        const colVals = board.colCriteria.map((c) => c.value);
        expect(new Set(colVals).size).toBe(3);

        // 5. No collision between row and col criteria
        for (const rv of rowVals) {
          expect(colVals).not.toContain(rv);
        }

        // 6. Grid is exactly 3x3
        expect(board.grid).toHaveLength(3);
        for (let r = 0; r < 3; r++) {
          expect(board.grid[r]).toHaveLength(3);
          for (let c = 0; c < 3; c++) {
            const cell = board.grid[r][c];
            expect(cell.row).toBe(r);
            expect(cell.col).toBe(c);
            expect(cell.rowCriterion.value).toBe(board.rowCriteria[r].value);
            expect(cell.colCriterion.value).toBe(board.colCriteria[c].value);
            expect(cell.occupiedBy).toBeNull();
            expect(cell.status).toBe("EMPTY");
          }
        }
      }
    });

    it("guarantees 100% deterministic reproducibility across multiple runs", async () => {
      const testSeeds = [
        "seed_alpha_2026",
        "daily_challenge_test",
        "savants_expert_grid",
        "seed_with_special_chars!@#$%",
      ];

      for (const seed of testSeeds) {
        const q1 = await generator.generate({ seed, difficulty: "hard", mode: "single-player" }, { skipCandidateValidation: true });
        const q2 = await generator.generate({ seed, difficulty: "hard", mode: "single-player" }, { skipCandidateValidation: true });

        expect(q1.content.id).toBe(q2.content.id);
        expect(q1.content.title).toBe(q2.content.title);
        expect(q1.content.rowCriteria.map((c) => c.value)).toEqual(q2.content.rowCriteria.map((c) => c.value));
        expect(q1.content.colCriteria.map((c) => c.value)).toEqual(q2.content.colCriteria.map((c) => c.value));
      }
    });
  });

  describe("2. Full Gameplay Simulations & Exploit Hardening", () => {
    const createTestGrid = (): GridCell[][] => {
      const rowCriteria = [
        { id: "r0", type: "CLUB" as const, label: "Real Madrid", value: "real-madrid" },
        { id: "r1", type: "CLUB" as const, label: "FC Barcelona", value: "fc-barcelona" },
        { id: "r2", type: "CLUB" as const, label: "Arsenal FC", value: "arsenal-fc" },
      ];
      const colCriteria = [
        { id: "c0", type: "NATIONALITY" as const, label: "Brazil", value: "Brazil" },
        { id: "c1", type: "NATIONALITY" as const, label: "France", value: "France" },
        { id: "c2", type: "CLUB" as const, label: "Chelsea", value: "chelsea" },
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
    };

    const makePlayer = (id: string, name: string, clubs: string[], nat: string, pos: string): CandidatePlayerDto => ({
      id,
      fullName: name,
      displayName: name,
      slug: id,
      nationality: { id: `nat-${nat.toLowerCase()}`, name: nat, code: nat.slice(0, 2).toUpperCase(), flagEmoji: "🌐" },
      positionCategory: pos,
      specificPosition: pos,
      clubsPlayedFor: clubs,
    });

    it("Scenario 1: Perfect player executes 9 valid moves claiming board with 100% accuracy", async () => {
      let grid = createTestGrid();
      let currentStats: TicTacToeStats | undefined = undefined;

      const players: [number, number, CandidatePlayerDto][] = [
        [0, 0, makePlayer("p1", "Vinicius Jr", ["real-madrid"], "Brazil", "Forward")],
        [0, 1, makePlayer("p2", "Karim Benzema", ["real-madrid"], "France", "Forward")],
        [0, 2, makePlayer("p3", "Eden Hazard", ["real-madrid", "chelsea"], "Belgium", "Forward")],
        [1, 0, makePlayer("p4", "Raphinha", ["fc-barcelona"], "Brazil", "Forward")],
        [1, 1, makePlayer("p5", "Thierry Henry", ["fc-barcelona", "arsenal-fc"], "France", "Forward")],
        [1, 2, makePlayer("p6", "Cesc Fabregas", ["fc-barcelona", "chelsea"], "Spain", "Midfielder")],
        [2, 0, makePlayer("p7", "Gabriel Martinelli", ["arsenal-fc"], "Brazil", "Forward")],
        [2, 1, makePlayer("p8", "William Saliba", ["arsenal-fc"], "France", "Defender")],
        [2, 2, makePlayer("p9", "Petr Cech", ["arsenal-fc", "chelsea"], "Czech Republic", "Goalkeeper")],
      ];

      for (let i = 0; i < players.length; i++) {
        const [r, c, player] = players[i];
        const res = await validator.validate({
          questionId: "test-q",
          timestamp: Date.now(),
          payload: { row: r, col: c, player, currentGrid: grid, currentStats },
        });

        expect(res.isValid).toBe(true);
        expect(res.updatedGrid).toBeDefined();
        grid = res.updatedGrid!;
        currentStats = res.updatedStats;

        if (i < 8) {
          expect(res.isGameOver).toBe(false);
        } else {
          expect(res.isGameOver).toBe(true);
          expect(isBoardFullyClaimed(grid)).toBe(true);
          expect(currentStats?.accuracy).toBe(100);
          expect(currentStats?.correctMoves).toBe(9);
          expect(currentStats?.incorrectMoves).toBe(0);
          expect(res.completedLines?.length).toBe(8); // Full grid = 8 lines
        }
      }
    });

    it("Scenario 2: Duplicate player placement exploit is strictly rejected", async () => {
      let grid = createTestGrid();
      const vini = makePlayer("p-vini", "Vinicius Jr", ["real-madrid"], "Brazil", "Forward");

      // Place Vini at (0,0)
      const res1 = await validator.validate({
        questionId: "test-q",
        timestamp: Date.now(),
        payload: { row: 0, col: 0, player: vini, currentGrid: grid },
      });
      expect(res1.isValid).toBe(true);
      grid = res1.updatedGrid!;

      // Try placing Vini again at (0,2) [Real Madrid x Forward]
      const res2 = await validator.validate({
        questionId: "test-q",
        timestamp: Date.now(),
        payload: { row: 0, col: 2, player: vini, currentGrid: grid },
      });
      expect(res2.isValid).toBe(false);
      expect(res2.isDuplicate).toBe(true);
      expect(res2.message).toContain("already placed on the board");
    });

    it("Scenario 3: Replay / duplicate submission on already occupied cell is rejected", async () => {
      let grid = createTestGrid();
      const vini = makePlayer("p-vini", "Vinicius Jr", ["real-madrid"], "Brazil", "Forward");
      const rodrygo = makePlayer("p-rodrygo", "Rodrygo", ["real-madrid"], "Brazil", "Forward");

      // Move 1
      const res1 = await validator.validate({
        questionId: "test-q",
        timestamp: Date.now(),
        payload: { row: 0, col: 0, player: vini, currentGrid: grid },
      });
      expect(res1.isValid).toBe(true);
      grid = res1.updatedGrid!;

      // Attempt to overwrite cell (0,0) with Rodrygo
      const res2 = await validator.validate({
        questionId: "test-q",
        timestamp: Date.now(),
        payload: { row: 0, col: 0, player: rodrygo, currentGrid: grid },
      });
      expect(res2.isValid).toBe(false);
      expect(res2.message).toContain("already claimed");
    });

    it("Scenario 4: Malformed input (out-of-bounds coordinates) is safely handled", async () => {
      const grid = createTestGrid();
      const player = makePlayer("p1", "Test Player", ["real-madrid"], "Brazil", "Forward");

      const badCoords = [
        [-1, 0],
        [0, 3],
        [99, 99],
        [0, -5],
      ];

      for (const [r, c] of badCoords) {
        const res = await validator.validate({
          questionId: "test-q",
          timestamp: Date.now(),
          payload: { row: r, col: c, player, currentGrid: grid },
        });
        expect(res.isValid).toBe(false);
        expect(res.message).toContain("Invalid cell coordinates");
      }
    });
  });

  describe("3. Scoring Engine Invariants & Edge Cases", () => {
    it("never returns negative score even with excessive hints and low accuracy", () => {
      const stats = calculateTicTacToeStats({
        correctMoves: 1,
        incorrectMoves: 20,
        completedLines: 0,
        claimedCount: 1,
        difficulty: "expert",
        hintsUsed: 10, // Penalty: 10 * 100 = 1000
      });

      expect(stats.score.totalScore).toBeGreaterThanOrEqual(0);
      expect(stats.score.totalScore).toBe(0); // Clamped at 0
    });

    it("correctly scales score across Easy, Medium, Hard, and Expert multipliers", () => {
      const baseInput = {
        correctMoves: 9,
        incorrectMoves: 0,
        completedLines: 8,
        claimedCount: 9,
      };

      const easyStats = calculateTicTacToeStats({ ...baseInput, difficulty: "easy" });
      const medStats = calculateTicTacToeStats({ ...baseInput, difficulty: "medium" });
      const hardStats = calculateTicTacToeStats({ ...baseInput, difficulty: "hard" });
      const expertStats = calculateTicTacToeStats({ ...baseInput, difficulty: "expert" });

      expect(easyStats.score.totalScore).toBeLessThan(medStats.score.totalScore);
      expect(medStats.score.totalScore).toBeLessThan(hardStats.score.totalScore);
      expect(hardStats.score.totalScore).toBeLessThan(expertStats.score.totalScore);

      // Exact ratios: Easy = 1.0x, Med = 1.5x, Hard = 2.0x, Expert = 3.0x
      // Base + AccBonus = 2900 + 580 = 3480
      expect(easyStats.score.totalScore).toBe(3480);
      expect(medStats.score.totalScore).toBe(5220);
      expect(hardStats.score.totalScore).toBe(6960);
      expect(expertStats.score.totalScore).toBe(10440);
    });
  });

  describe("4. Daily Challenge Timezone & Seed Determinism", () => {
    it("produces identical UTC dateKey regardless of local time representation", () => {
      // Create specific UTC moment: 2026-08-17 14:30:00 UTC
      const date = new Date(Date.UTC(2026, 7, 17, 14, 30, 0));
      const key = dailyService.getDailyDateKey(date);
      expect(key).toBe("2026-08-17");

      const seed = dailyService.getDailySeed(date, "football-tic-tac-toe");
      expect(seed).toBe("daily:football-tic-tac-toe:2026-08-17");
    });

    it("correctly rolls over dateKey at exactly 00:00:00 UTC", () => {
      const dateDay1 = new Date(Date.UTC(2026, 7, 17, 23, 59, 59));
      const dateDay2 = new Date(Date.UTC(2026, 7, 18, 0, 0, 0));

      expect(dailyService.getDailyDateKey(dateDay1)).toBe("2026-08-17");
      expect(dailyService.getDailyDateKey(dateDay2)).toBe("2026-08-18");
      expect(dailyService.getDailySeed(dateDay1)).not.toBe(dailyService.getDailySeed(dateDay2));
    });
  });
});
