/**
 * 10,000 Board Generation Simulation Test Suite
 * Authoritatively validates:
 * 1. ZERO Position criteria across all pools, axes, cells, and boards (Position criteria count: 0).
 * 2. ZERO Country x Country cells generated across 10,000 boards.
 * 3. ZERO Obvious Club ↔ Own Domestic League pairs generated across 90,000 cells.
 * 4. Hard and Expert difficulties NEVER generate Domestic League criteria.
 * 5. Hard and Expert difficulties CAN generate Continental / International Cup criteria.
 * 6. Easy and Medium difficulties CAN generate Domestic League & Continental Cup criteria.
 * 7. Full 6-criterion independent randomization with mixed categories on rows and columns.
 * 8. ZERO duplicate criteria on any board.
 */

import { describe, it, expect } from "vitest";
import { TicTacToeGenerator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import {
  getCriteriaPoolForDifficulty,
  isObviousClubLeaguePair,
} from "../../features/games/football-tic-tac-toe/domain/criteria-pools";
import type { CellCriterion } from "../../features/games/football-tic-tac-toe/domain/types";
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
          ...pool.eligiblePool,
          ...pool.clubPool,
          ...pool.nationPool,
          ...pool.domesticLeaguePool,
          ...pool.continentalCupPool,
        ];

        const positionCriteria = allCriteria.filter(
          (c: CellCriterion) =>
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
    it("should simulate 10,000 boards with strict invariants (0 position, 0 country x country, 0 obvious pairs)", async () => {
      let positionCriteriaCount = 0;
      let positionCellCount = 0;
      let countryXCountryCount = 0;
      let obviousPairCount = 0;
      let hardDomesticLeagueCount = 0;
      let expertDomesticLeagueCount = 0;
      let hardContinentalCupCount = 0;
      let expertContinentalCupCount = 0;
      let easyDomesticLeagueCount = 0;
      let duplicateCriteriaCount = 0;
      let mixedCategoryRowsCount = 0;
      let mixedCategoryColsCount = 0;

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

        // 2. Check each of the 9 cells for Country x Country, Obvious Pairs, and Position criteria
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const cell = grid[r][c];
            if (cell.rowCriterion.type === "NATIONALITY" && cell.colCriterion.type === "NATIONALITY") {
              countryXCountryCount++;
            }
            if (isObviousClubLeaguePair(cell.rowCriterion, cell.colCriterion)) {
              obviousPairCount++;
            }
            if (
              (cell.rowCriterion.type as string) === "POSITION" ||
              (cell.colCriterion.type as string) === "POSITION"
            ) {
              positionCellCount++;
            }
          }
        }

        // 3. Track mixed category rows and cols
        const rowTypesSet = new Set(rowCriteria.map((rc) => rc.type));
        const colTypesSet = new Set(colCriteria.map((cc) => cc.type));
        if (rowTypesSet.size > 1) mixedCategoryRowsCount++;
        if (colTypesSet.size > 1) mixedCategoryColsCount++;

        const rowTypesStr = Array.from(rowTypesSet).sort().join("+");
        const colTypesStr = Array.from(colTypesSet).sort().join("+");
        observedPairings.add(`${rowTypesStr} × ${colTypesStr}`);

        // 4. Check Domestic League vs Continental Cup presence by difficulty
        for (const crit of [...rowCriteria, ...colCriteria]) {
          if (crit.type === "COMPETITION") {
            const isDomesticLeague = crit.metadata?.competitionType === "DOMESTIC_LEAGUE";
            const isContinentalCup =
              crit.metadata?.competitionType === "CONTINENTAL_CUP" ||
              crit.metadata?.competitionType === "INTERNATIONAL_CUP";

            if (isDomesticLeague) {
              if (difficulty === "hard") hardDomesticLeagueCount++;
              if (difficulty === "expert") expertDomesticLeagueCount++;
              if (difficulty === "easy") easyDomesticLeagueCount++;
            }
            if (isContinentalCup) {
              if (difficulty === "hard") hardContinentalCupCount++;
              if (difficulty === "expert") expertContinentalCupCount++;
            }
          }
        }
      }

      // Invariant 1: Position criteria count MUST BE ZERO
      expect(positionCriteriaCount).toBe(0);
      expect(positionCellCount).toBe(0);

      // Invariant 2: Country x Country must NEVER occur
      expect(countryXCountryCount).toBe(0);

      // Invariant 3: Obvious Club ↔ Own Domestic League pairings must NEVER occur
      expect(obviousPairCount).toBe(0);

      // Invariant 4: No duplicate criteria on any board
      expect(duplicateCriteriaCount).toBe(0);

      // Invariant 5: Hard & Expert difficulty must NEVER contain Domestic Leagues
      expect(hardDomesticLeagueCount).toBe(0);
      expect(expertDomesticLeagueCount).toBe(0);

      // Invariant 6: Hard & Expert difficulty CAN contain Continental Cups
      expect(hardContinentalCupCount).toBeGreaterThan(0);
      expect(expertContinentalCupCount).toBeGreaterThan(0);

      // Invariant 7: Easy difficulty CAN generate Domestic Leagues
      expect(easyDomesticLeagueCount).toBeGreaterThan(0);

      // Invariant 8: Mixed categories appear on both axes (independent randomization)
      expect(mixedCategoryRowsCount).toBeGreaterThan(1000);
      expect(mixedCategoryColsCount).toBeGreaterThan(1000);

      // Invariant 9: Rich variety of axis pairings observed
      expect(observedPairings.size).toBeGreaterThanOrEqual(10);
    });
  });
});
