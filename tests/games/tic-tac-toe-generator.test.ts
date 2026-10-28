import { describe, expect, it } from "vitest";
import {
  CustomCriteriaGenerationError,
  TIER_1_CLUBS,
  TicTacToeGenerator,
  getCriteriaPoolForDifficulty,
  hashSeed,
} from "../../features/games/football-tic-tac-toe";

describe("TicTacToeGenerator (Deterministic Board Generation)", () => {
  const generator = new TicTacToeGenerator();

  it("produces identical board criteria and grid for the exact same seed", async () => {
    const seed = "daily-challenge-2026-08-17";
    const boardA = await generator.generate({ seed, difficulty: "medium" }, { skipCandidateValidation: true });
    const boardB = await generator.generate({ seed, difficulty: "medium" }, { skipCandidateValidation: true });

    expect(boardA.content.rowCriteria).toEqual(boardB.content.rowCriteria);
    expect(boardA.content.colCriteria).toEqual(boardB.content.colCriteria);
    expect(boardA.content.grid.length).toBe(3);
    expect(boardA.content.grid[0].length).toBe(3);
  });

  it("produces distinct boards for different seeds", async () => {
    const board1 = await generator.generate({ seed: "seed-alpha", difficulty: "medium" }, { skipCandidateValidation: true });
    const board2 = await generator.generate({ seed: "seed-beta", difficulty: "medium" }, { skipCandidateValidation: true });

    const rowLabels1 = board1.content.rowCriteria.map((c) => c.label).join(",");
    const rowLabels2 = board2.content.rowCriteria.map((c) => c.label).join(",");

    expect(rowLabels1).not.toBe(rowLabels2);
  });

  it("ensures no criterion is repeated across both rows and columns in the same board", async () => {
    const seeds = ["seed-1", "seed-2", "seed-3", "seed-4", "seed-5"];

    for (const seed of seeds) {
      const q = await generator.generate({ seed, difficulty: "easy" }, { skipCandidateValidation: true });
      const rowVals = new Set(q.content.rowCriteria.map((c) => c.value));
      const colVals = new Set(q.content.colCriteria.map((c) => c.value));

      // No intersection between row criteria and column criteria
      for (const val of colVals) {
        expect(rowVals.has(val)).toBe(false);
      }
    }
  });

  it("supports all 4 difficulty levels (easy, medium, hard, expert)", async () => {
    const difficulties = ["easy", "medium", "hard", "expert"] as const;

    for (const diff of difficulties) {
      const q = await generator.generate({ seed: "diff-test-seed", difficulty: diff }, { skipCandidateValidation: true });
      expect(q.difficulty).toBe(diff);
      expect(q.content.difficulty).toBe(diff);
      expect(q.content.grid).toHaveLength(3);
      expect(q.content.grid[0]).toHaveLength(3);
    }
  });

  it("hashes seeds deterministically", () => {
    const hash1 = hashSeed("hello-world");
    const hash2 = hashSeed("hello-world");
    const hash3 = hashSeed("different-seed");

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(typeof hash1).toBe("number");
  });

  it("ensures neither row axis nor column axis consists entirely of the same criterion type", async () => {
    const seeds = ["seed-mix-1", "seed-mix-2", "seed-mix-3", "seed-mix-4", "seed-mix-5", "seed-mix-6"];
    const difficulties = ["easy", "medium", "hard", "expert"] as const;

    for (const seed of seeds) {
      for (const diff of difficulties) {
        const q = await generator.generate({ seed, difficulty: diff }, { skipCandidateValidation: true });
        const rowTypes = new Set(q.content.rowCriteria.map((c) => c.type));
        const colTypes = new Set(q.content.colCriteria.map((c) => c.type));

        expect(rowTypes.size).toBeGreaterThanOrEqual(2);
        expect(colTypes.size).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("excludes Europa League (EL) and Conference League (UCOL) from Easy mode while keeping Champions League (CL)", () => {
    const easyPool = getCriteriaPoolForDifficulty("easy");
    const easyCompValues = easyPool.competitionPool.map((c) => c.value);

    expect(easyCompValues).toContain("CL");
    expect(easyCompValues).not.toContain("EL");
    expect(easyCompValues).not.toContain("UCOL");

    // Medium, Hard, and Expert retain EL and UCOL
    for (const diff of ["medium", "hard", "expert"] as const) {
      const pool = getCriteriaPoolForDifficulty(diff);
      const compValues = pool.competitionPool.map((c) => c.value);
      expect(compValues).toContain("CL");
      expect(compValues).toContain("EL");
      expect(compValues).toContain("UCOL");
    }
  });

  it("supports Custom Mode board generation including single-category (Clubs-only) selections", async () => {
    const clubOnlyIds = TIER_1_CLUBS.slice(0, 8).map((c) => c.id);
    const question = await generator.generate(
      { seed: "custom-clubs-seed", difficulty: "medium" },
      { customCriteriaIds: clubOnlyIds, skipCandidateValidation: true }
    );

    expect(question.content.isCustom).toBe(true);
    expect(question.content.rowCriteria).toHaveLength(3);
    expect(question.content.colCriteria).toHaveLength(3);

    const selectedSet = new Set(clubOnlyIds);
    for (const c of [...question.content.rowCriteria, ...question.content.colCriteria]) {
      expect(selectedSet.has(c.id)).toBe(true);
      expect(c.type).toBe("CLUB");
    }
  });

  it("throws CustomCriteriaGenerationError when fewer than 6 criteria or Nationality-only criteria are provided", async () => {
    await expect(
      generator.generate(
        { seed: "invalid-custom-1", difficulty: "medium" },
        { customCriteriaIds: ["club-real-madrid", "club-fc-barcelona"], skipCandidateValidation: true }
      )
    ).rejects.toThrow(CustomCriteriaGenerationError);

    await expect(
      generator.generate(
        { seed: "invalid-custom-2", difficulty: "medium" },
        {
          customCriteriaIds: [
            "nat-brazil",
            "nat-france",
            "nat-argentina",
            "nat-england",
            "nat-spain",
            "nat-germany",
          ],
          skipCandidateValidation: true,
        }
      )
    ).rejects.toThrow(CustomCriteriaGenerationError);
  });

  it("circuit-breaks immediately and returns a valid fallback board when the database connection times out", async () => {
    const globalCircuit = globalThis as unknown as { dbUnreachableUntilMs?: number };
    let dbCallCount = 0;

    const failingQueryService = {
      findPlayersWhoPlayedForBothClubs: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByClubAndNationality: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByClubAndCompetition: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByClubAndWonCompetition: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByNationalityAndCompetition: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByNationalityAndWonCompetition: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByBothCompetitions: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
      findPlayersByBothWonCompetitions: async () => {
        dbCallCount++;
        globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
        return [];
      },
    };

    try {
      globalCircuit.dbUnreachableUntilMs = 0;
      const genWithFailingDb = new TicTacToeGenerator(failingQueryService as never);

      const board1 = await genWithFailingDb.generate({
        seed: "timeout-circuit-seed-1",
        difficulty: "medium",
        mode: "single-player",
      });

      // Only 1 probe query should be attempted before the circuit breaker trips
      expect(dbCallCount).toBe(1);
      expect(board1.content.grid).toHaveLength(3);
      expect(board1.content.rowCriteria).toHaveLength(3);
      expect(board1.content.colCriteria).toHaveLength(3);

      // Subsequent call while circuit is open should make 0 DB calls
      const board2 = await genWithFailingDb.generate({
        seed: "timeout-circuit-seed-2",
        difficulty: "hard",
        mode: "local-multiplayer",
      });
      expect(dbCallCount).toBe(1);
      expect(board2.content.grid).toHaveLength(3);
    } finally {
      globalCircuit.dbUnreachableUntilMs = 0;
    }
  });
});
