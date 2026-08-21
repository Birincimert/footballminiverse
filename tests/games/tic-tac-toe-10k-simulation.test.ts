import { describe, expect, it } from "vitest";
import { TicTacToeGenerator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import { isObviousClubLeaguePair } from "../../features/games/football-tic-tac-toe/domain/criteria-pools";
import type { GameDifficulty } from "../../features/games/core";

describe("Tic-Tac-Toe 10,000 Board Invariant & Performance Simulation", () => {
  const generator = new TicTacToeGenerator();
  const difficulties: GameDifficulty[] = ["easy", "medium", "hard", "expert"];
  const BOARDS_PER_TIER = 10_000;

  for (const difficulty of difficulties) {
    it(`should generate 10,000 valid ${difficulty.toUpperCase()} boards in under 1ms per board with 100% invariant compliance`, async () => {
      const startTime = performance.now();

      for (let i = 0; i < BOARDS_PER_TIER; i++) {
        const seed = `sim_${difficulty}_${i}_${(i * 7919) % 65537}`;
        const question = await generator.generate(
          { seed, difficulty, mode: "single-player" },
          { skipCandidateValidation: true }
        );

        const board = question.content;

        // 1. Grid structure check (3x3 = 9 cells)
        expect(board.rowCriteria.length).toBe(3);
        expect(board.colCriteria.length).toBe(3);
        expect(board.grid.length).toBe(3);
        for (let r = 0; r < 3; r++) {
          expect(board.grid[r].length).toBe(3);
        }

        // 2. Anti-Axis-Locking Invariant (no axis composed entirely of 1 type)
        const rowTypes = new Set(board.rowCriteria.map((c) => c.type));
        const colTypes = new Set(board.colCriteria.map((c) => c.type));
        expect(rowTypes.size).toBeGreaterThanOrEqual(2);
        expect(colTypes.size).toBeGreaterThanOrEqual(2);

        // 3. Duplicate Criterion Invariant (0 duplicate criteria anywhere on 6 slots)
        const allCritIds = [...board.rowCriteria.map((c) => c.id), ...board.colCriteria.map((c) => c.id)];
        expect(new Set(allCritIds).size).toBe(6);

        // 4. Position criteria forbidden
        for (const crit of [...board.rowCriteria, ...board.colCriteria]) {
          expect((crit as { type: string }).type).not.toBe("POSITION");
        }

        // 5. Domestic leagues forbidden in Hard & Expert
        if (difficulty === "hard" || difficulty === "expert") {
          for (const crit of [...board.rowCriteria, ...board.colCriteria]) {
            if (crit.type === "COMPETITION") {
              expect(crit.metadata?.competitionType).not.toBe("DOMESTIC_LEAGUE");
            }
          }
        }

        // 6. Cell-level Intersection Invariants across all 9 cells
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const rowCrit = board.rowCriteria[r];
            const colCrit = board.colCriteria[c];

            // 6a. Country x Country is strictly forbidden
            const isCountryXCountry = rowCrit.type === "NATIONALITY" && colCrit.type === "NATIONALITY";
            expect(isCountryXCountry).toBe(false);

            // 6b. Obvious Club x Own Domestic League is strictly forbidden
            const isObvious = isObviousClubLeaguePair(rowCrit, colCrit);
            expect(isObvious).toBe(false);
          }
        }
      }

      const totalDuration = performance.now() - startTime;
      const avgMsPerBoard = totalDuration / BOARDS_PER_TIER;

      console.log(
        `⚡ ${difficulty.toUpperCase()} 10k Simulation: Total ${totalDuration.toFixed(2)}ms | Average: ${avgMsPerBoard.toFixed(4)}ms/board`
      );

      // Performance Benchmark: Sub-millisecond generation (< 1.0 ms)
      expect(avgMsPerBoard).toBeLessThan(1.0);
    });
  }

  it("should maintain deterministic seed reproducibility across 1,000 boards", async () => {
    for (let i = 0; i < 1_000; i++) {
      const seed = `deterministic_test_seed_${i}`;
      const [boardA, boardB] = await Promise.all([
        generator.generate({ seed, difficulty: "medium", mode: "single-player" }, { skipCandidateValidation: true }),
        generator.generate({ seed, difficulty: "medium", mode: "single-player" }, { skipCandidateValidation: true }),
      ]);

      expect(boardA.content.id).toBe(boardB.content.id);
      expect(boardA.content.rowCriteria.map((c) => c.id)).toEqual(boardB.content.rowCriteria.map((c) => c.id));
      expect(boardA.content.colCriteria.map((c) => c.id)).toEqual(boardB.content.colCriteria.map((c) => c.id));
    }
  });
});
