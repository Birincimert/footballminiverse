/**
 * 10,000 Board Generation Simulation Test Suite
 * Authoritatively validates:
 * 1. ZERO Axis-Locked Row boards (axis-locked row boards: 0).
 * 2. ZERO Axis-Locked Column boards (axis-locked column boards: 0).
 * 3. ZERO Unsolvable boards / cells (unsolvable boards: 0, 9 cells solvable per board).
 * 4. ZERO Country x Country cells generated across 10,000 boards (Country x Country cells: 0).
 * 5. ZERO Obvious Club ↔ Own Domestic League pairs generated across 90,000 cells.
 * 6. ZERO Domestic League criteria in Hard & Expert difficulties.
 * 7. ZERO Position criteria across all pools, axes, cells, and boards.
 * 8. ZERO duplicate criteria on any board.
 * 9. Mixed categories on both axes (Independent 6-criterion slot selection).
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

  describe("10,000 Board Randomized Generation Simulation & Invariant Statistics", () => {
    it("should simulate 10,000 boards with strict invariants (0 axis-locked, 0 country x country, 0 obvious pairs, 0 hard domestic leagues)", async () => {
      let axisLockedRowBoards = 0;
      let axisLockedColBoards = 0;
      let unsolvableCells = 0;
      let countryXCountryCount = 0;
      let obviousPairCount = 0;
      let hardDomesticLeagueCount = 0;
      let expertDomesticLeagueCount = 0;
      let hardContinentalCupCount = 0;
      let expertContinentalCupCount = 0;
      let easyDomesticLeagueCount = 0;
      let duplicateCriteriaCount = 0;
      let positionCriteriaCount = 0;
      let positionCellCount = 0;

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

        // 2. Check each of the 9 cells for Country x Country, Obvious Pairs, and Solvability estimate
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
            if ((cell.candidateCountEstimate ?? 0) < 1) {
              unsolvableCells++;
            }
          }
        }

        // 3. Check Axis-Locking (Neither axis may consist entirely of one type)
        const rowTypesSet = new Set(rowCriteria.map((rc) => rc.type));
        const colTypesSet = new Set(colCriteria.map((cc) => cc.type));
        if (rowTypesSet.size <= 1) axisLockedRowBoards++;
        if (colTypesSet.size <= 1) axisLockedColBoards++;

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

      // Assertions matching expected statistics:
      expect(axisLockedRowBoards).toBe(0);
      expect(axisLockedColBoards).toBe(0);
      expect(unsolvableCells).toBe(0);
      expect(countryXCountryCount).toBe(0);
      expect(obviousPairCount).toBe(0);
      expect(hardDomesticLeagueCount).toBe(0);
      expect(expertDomesticLeagueCount).toBe(0);
      expect(duplicateCriteriaCount).toBe(0);
      expect(positionCriteriaCount).toBe(0);
      expect(positionCellCount).toBe(0);

      // Verify rich diversity
      expect(hardContinentalCupCount).toBeGreaterThan(0);
      expect(expertContinentalCupCount).toBeGreaterThan(0);
      expect(easyDomesticLeagueCount).toBeGreaterThan(0);
      expect(observedPairings.size).toBeGreaterThanOrEqual(5);
    });
  });
});
