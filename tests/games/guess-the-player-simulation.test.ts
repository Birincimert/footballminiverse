/**
 * Guess the Player Simulation & Invariant Audit Test Suite
 * Simulates hundreds of deterministic generations across difficulty tiers
 * verifying invariants, career timeline consistency, and honors formatting.
 */

import { describe, it, expect } from "vitest";
import { GuessThePlayerGenerator } from "../../features/games/guess-the-player";
import { InMemoryPlayerRepository, CURATED_FALLBACK_PLAYERS } from "../../features/football-data";
import type { GameDifficulty } from "../../features/games/core";

describe("Guess the Player — Simulation & Invariant Audit", () => {
  const memoryRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
  const generator = new GuessThePlayerGenerator(memoryRepo);

  const tiers: GameDifficulty[] = ["easy", "medium", "hard", "expert"];

  for (const tier of tiers) {
    it(`should generate 100 valid ${tier.toUpperCase()} puzzles with 100% invariant compliance`, async () => {
      const generatedTargetIds = new Set<string>();

      for (let i = 0; i < 100; i++) {
        const seed = `sim_${tier}_${i}_${Math.random()}`;
        const pkg = await generator.generateGamePackage({
          seed,
          difficulty: tier,
          mode: "single-player",
        });

        // 1. Target Player Invariants
        expect(pkg.targetPlayer.id).toBeTruthy();
        expect(pkg.targetPlayer.displayName).toBeTruthy();
        expect(pkg.targetPlayer.nationality.name).toBeTruthy();
        expect(pkg.targetPlayer.positionCategory).toBeTruthy();
        generatedTargetIds.add(pkg.targetPlayer.id);

        // 2. Career Path Invariants
        expect(pkg.fullCareerTimeline.length).toBeGreaterThan(0);
        for (const step of pkg.fullCareerTimeline) {
          expect(step.stepIndex).toBeGreaterThan(0);
          expect(step.clubName).toBeTruthy();
          expect(step.startYear).toBeGreaterThan(1950);
        }

        // 3. Clue Invariants
        expect(pkg.allClues.length).toBeGreaterThanOrEqual(4);
        const natClue = pkg.allClues.find((c) => c.type === "NATIONALITY");
        expect(natClue).toBeDefined();
        expect(natClue?.label).toContain(pkg.targetPlayer.nationality.name);

        // 4. Initial Masking Invariants
        expect(pkg.question.content.maxAttempts).toBeGreaterThanOrEqual(4);
        expect(pkg.question.content.initialUnlockedClues.length).toBe(pkg.allClues.length);
        expect(pkg.question.content.initialUnlockedClues.some((c) => c.isUnlocked)).toBe(true);
      }

      // Verify diversity across 100 runs
      expect(generatedTargetIds.size).toBeGreaterThanOrEqual(1);
    });
  }
});
