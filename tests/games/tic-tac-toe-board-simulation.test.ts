/**
 * 10,000 Board Generation Simulation Test Suite
 * Authoritatively validates:
 * 1. ZERO Position criteria across all pools, axes, cells, and boards (Position criteria count: 0).
 * 2. ZERO Country x Country cells generated across 10,000 boards.
 * 3. Hard and Expert difficulties NEVER generate League / Competition criteria.
 * 4. Easy difficulty CAN generate League / Competition criteria.
 * 5. Randomized axis category combinations (ClubxClub, ClubxCountry, CountryxClub, ClubxLeague, etc.).
 * 6. No duplicate criteria on any board.
 */

import { describe, it, expect } from "vitest";
import { TicTacToeGenerator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import { getCriteriaPoolForDifficulty } from "../../features/games/football-tic-tac-toe/domain/criteria-pools";
import type { GameDifficulty } from "../../features/games/core";

describe("10,000 Tic-Tac-Toe Board Generation Simulation", () => {
  const generator = new TicTacToeGenerator();
  const SIMULATION_COUNT = 10_000;
  const difficulties: GameDifficulty[] = ["easy", "medium", "hard", "expert"];

  describe("Criteria Pool Zero-Position Invariant", () => {
    it("should confirm 0 position criteria exist in any difficulty pool", () => {
      for (const difficulty of difficulties) {
        const pool = getCriteriaPoolForDifficulty(difficulty);
        const allCriteria = [
          ...pool.clubPool,
          ...pool.nationPool,
          ...pool.competitionPool,
          ...pool.rowClubPool,
          ...pool.colPool,
        ];

        const positionCriteria = allCriteria.filter((c: CellCriterion) =>
          c.type === ("POSITION" as unknown as typeof c.type) ||
          /goalkeeper|defender|midfielder|forward|winger|striker/i.test(c.id) ||
          /goalkeeper|defender|midfielder|forward|winger|striker/i.test(c.label)
        );

        expect(
          positionCriteria.length,
          `Found position criteria in difficulty tier ${difficulty}: ${JSON.stringify(positionCriteria)}`
        ).toBe(0);
      }
    });
  });

  describe("10,000 Board Randomized Generation Simulation", () => {
    it("should simulate 10,000 boards with strict invariants (0 position, 0 country x country)", async () => {
      let positionCriteriaCount = 0;
      let positionCellCount = 0;
      let countryXCountryCount = 0;
      let hardLeagueCount = 0;
      let expertLeagueCount = 0;
      let easyLeagueCount = 0;
      let duplicateCriteriaCount = 0;

      const observedPairings = new Set<string>();

      for (let i = 0; i < SIMULATION_COUNT; i++) {
        const difficulty = difficulties[i % difficulties.length];
        const seed = `sim_seed_${i}_${difficulty}`;

        const question = await generator.generate(
          { seed, difficulty, mode: "single-player" },
          { skipCandidateValidation: true }
        );

        const board = question.content;
        const { rowCriteria, colCriteria, grid } = board;

        // 1. Check duplicate criteria on board
        const criteriaIds = new Set<string>();
        for (const r of rowCriteria) {
          if (criteriaIds.has(r.id)) duplicateCriteriaCount++;
          criteriaIds.add(r.id);
          if ((r.type as string) === "POSITION") positionCriteriaCount++;
        }
        for (const c of colCriteria) {
          if (criteriaIds.has(c.id)) duplicateCriteriaCount++;
          criteriaIds.add(c.id);
          if ((c.type as string) === "POSITION") positionCriteriaCount++;
        }

        // 2. Check each of the 9 cells for Country x Country and Position criteria
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const cell = grid[r][c];
            if (cell.rowCriterion.type === "NATIONALITY" && cell.colCriterion.type === "NATIONALITY") {
              countryXCountryCount++;
            }
            if (
              (cell.rowCriterion.type as string) === "POSITION" ||
              (cell.colCriterion.type as string) === "POSITION"
            ) {
              positionCellCount++;
            }
          }
        }

        // 3. Check Axis category combination
        const rowTypes = Array.from(new Set(rowCriteria.map((rc) => rc.type))).sort().join("+");
        const colTypes = Array.from(new Set(colCriteria.map((cc) => cc.type))).sort().join("+");
        observedPairings.add(`${rowTypes} × ${colTypes}`);

        // 4. Check League presence by difficulty
        const hasLeague =
          rowCriteria.some((rc) => rc.type === "COMPETITION") ||
          colCriteria.some((cc) => cc.type === "COMPETITION");

        if (hasLeague) {
          if (difficulty === "hard") hardLeagueCount++;
          if (difficulty === "expert") expertLeagueCount++;
          if (difficulty === "easy") easyLeagueCount++;
        }
      }

      // Invariant 1: Position criteria count MUST BE ZERO
      expect(positionCriteriaCount).toBe(0);
      expect(positionCellCount).toBe(0);

      // Invariant 2: Country x Country must NEVER occur
      expect(countryXCountryCount).toBe(0);

      // Invariant 3: No duplicate criteria on any board
      expect(duplicateCriteriaCount).toBe(0);

      // Invariant 4: Hard difficulty must NEVER contain Leagues
      expect(hardLeagueCount).toBe(0);

      // Invariant 5: Expert difficulty must NEVER contain Leagues
      expect(expertLeagueCount).toBe(0);

      // Invariant 6: Easy difficulty CAN generate Leagues
      expect(easyLeagueCount).toBeGreaterThan(0);

      // Invariant 7: Dynamic axis variety observed
      expect(observedPairings.size).toBeGreaterThanOrEqual(4);
      expect(observedPairings.has("CLUB × NATIONALITY") || observedPairings.has("NATIONALITY × CLUB")).toBe(true);
      expect(observedPairings.has("CLUB × CLUB")).toBe(true);
    });
  });
});
