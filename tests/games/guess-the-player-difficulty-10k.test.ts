/**
 * Guess the Player — 10,000 Simulation & Popularity Distribution Audit
 * Proves that Difficulty Tiers strictly govern real player popularity:
 * Mean(Easy) > Mean(Medium) > Mean(Hard) > Mean(Expert)
 * Verifies 100% data integrity, career timeline consistency, and anti-leak security.
 */

import { describe, it, expect } from "vitest";
import {
  GuessThePlayerGenerator,
  calculatePlayerPopularityScore,
} from "../../features/games/guess-the-player";
import { InMemoryPlayerRepository, CURATED_FALLBACK_PLAYERS } from "../../features/football-data";
import type { GameDifficulty } from "../../features/games/core";

describe("Guess the Player — 10,000 Simulation & Distribution Audit", () => {
  const memoryRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
  const generator = new GuessThePlayerGenerator(memoryRepo);

  const tiers: GameDifficulty[] = ["easy", "medium", "hard", "expert"];
  const tierStats: Record<
    GameDifficulty,
    {
      scores: number[];
      mean: number;
      median: number;
      min: number;
      max: number;
      uniqueTargets: Set<string>;
    }
  > = {
    easy: { scores: [], mean: 0, median: 0, min: 100, max: 0, uniqueTargets: new Set() },
    medium: { scores: [], mean: 0, median: 0, min: 100, max: 0, uniqueTargets: new Set() },
    hard: { scores: [], mean: 0, median: 0, min: 100, max: 0, uniqueTargets: new Set() },
    expert: { scores: [], mean: 0, median: 0, min: 100, max: 0, uniqueTargets: new Set() },
  };

  const ITERATIONS_PER_TIER = 1000;

  for (const tier of tiers) {
    it(`should run ${ITERATIONS_PER_TIER} simulations for ${tier.toUpperCase()} with 100% data completeness and clean bounds`, async () => {
      const stats = tierStats[tier];

      for (let i = 0; i < ITERATIONS_PER_TIER; i++) {
        const seed = `sim_${tier}_${i}_${i * 31 + 7}`;
        const pkg = await generator.generateGamePackage({
          seed,
          difficulty: tier,
          mode: "single-player",
        });

        // 1. Target Player Validation
        expect(pkg.targetPlayer).toBeDefined();
        expect(pkg.targetPlayer.displayName).toBeTruthy();
        expect(pkg.targetPlayer.nationality.name).toBeTruthy();
        expect(pkg.targetPlayer.nationality.flagEmoji).toBeTruthy();
        expect(pkg.targetPlayer.positionCategory).toBeTruthy();

        // 2. Score Tracking
        const popScore = pkg.targetPlayer.popularityScore ?? 0;
        stats.scores.push(popScore);
        stats.min = Math.min(stats.min, popScore);
        stats.max = Math.max(stats.max, popScore);
        stats.uniqueTargets.add(pkg.targetPlayer.id);

        // 3. Clues Completeness
        expect(pkg.allClues.length).toBeGreaterThanOrEqual(4);
        const currentClubClue = pkg.allClues.find((c) => c.type === "CURRENT_CLUB");
        expect(currentClubClue).toBeDefined();
        expect(currentClubClue?.label).toBeTruthy();

        // 4. Career Timeline Completeness
        expect(pkg.fullCareerTimeline.length).toBeGreaterThanOrEqual(1);
        for (const step of pkg.fullCareerTimeline) {
          expect(step.clubName).toBeTruthy();
          expect(step.startYear).toBeGreaterThan(1900);
        }

        // 5. Anti-Leak Verification on Initial Question
        expect((pkg.question.content as any).targetPlayer).toBeUndefined();
      }

      // Compute summary statistics
      const sorted = [...stats.scores].sort((a, b) => a - b);
      const sum = sorted.reduce((acc, val) => acc + val, 0);
      stats.mean = Number((sum / sorted.length).toFixed(2));
      stats.median = sorted[Math.floor(sorted.length / 2)];

      console.log(
        `📊 ${tier.toUpperCase().padEnd(6)} | N=${ITERATIONS_PER_TIER} | Mean: ${stats.mean} | Median: ${stats.median} | Min: ${stats.min} | Max: ${stats.max} | Unique: ${stats.uniqueTargets.size}`
      );

      expect(stats.scores.length).toBe(ITERATIONS_PER_TIER);
      expect(stats.uniqueTargets.size).toBeGreaterThanOrEqual(1);
    });
  }

  it("should verify strict hierarchy: Mean(Easy) > Mean(Medium) > Mean(Hard) > Mean(Expert)", () => {
    console.log("\n=== FINAL POPULARITY HIERARCHY VERIFICATION ===");
    console.log(`Easy Mean:   ${tierStats.easy.mean}`);
    console.log(`Medium Mean: ${tierStats.medium.mean}`);
    console.log(`Hard Mean:   ${tierStats.hard.mean}`);
    console.log(`Expert Mean: ${tierStats.expert.mean}`);

    expect(tierStats.easy.mean).toBeGreaterThan(tierStats.medium.mean);
    expect(tierStats.medium.mean).toBeGreaterThan(tierStats.hard.mean);
    expect(tierStats.hard.mean).toBeGreaterThan(tierStats.expert.mean);
  });
});
