import { describe, expect, it } from "vitest";
import {
  DailyChallengeService,
  DifficultyService,
  ScoringEngine,
  dailyChallengeService,
  difficultyService,
  getDifficultyConfig,
} from "../../features/games/core";
import { SeededRandomSource } from "../../features/football-data";

describe("Game Engine Foundation - Core Services", () => {
  describe("Deterministic Seed & PRNG", () => {
    it("produces identical random sequences for identical seeds", () => {
      const prng1 = new SeededRandomSource(12345);
      const prng2 = new SeededRandomSource(12345);

      const seq1 = [prng1.next(), prng1.nextInt(1, 100), prng1.next()];
      const seq2 = [prng2.next(), prng2.nextInt(1, 100), prng2.next()];

      expect(seq1).toEqual(seq2);
    });

    it("produces different random sequences for different seeds", () => {
      const prng1 = new SeededRandomSource(11111);
      const prng2 = new SeededRandomSource(99999);

      expect(prng1.next()).not.toEqual(prng2.next());
    });

    it("shuffles arrays deterministically", () => {
      const items = ["A", "B", "C", "D", "E", "F"];
      const prng1 = new SeededRandomSource(42);
      const prng2 = new SeededRandomSource(42);

      const shuffled1 = prng1.shuffle(items);
      const shuffled2 = prng2.shuffle(items);

      expect(shuffled1).toEqual(shuffled2);
      expect(shuffled1).toHaveLength(items.length);
    });
  });

  describe("Daily Challenge Service", () => {
    const service = new DailyChallengeService();

    it("generates deterministic date keys and seeds", () => {
      const testDate = new Date(Date.UTC(2026, 7, 17)); // Aug 17, 2026
      const dateKey = service.getDailyDateKey(testDate);
      const seed = service.getDailySeed(testDate, "football-tic-tac-toe");

      expect(dateKey).toBe("2026-08-17");
      expect(seed).toBe("daily:football-tic-tac-toe:2026-08-17");
    });

    it("validates date keys correctly", () => {
      expect(service.isDateKeyValid("2026-08-17")).toBe(true);
      expect(service.isDateKeyValid("2026-02-30")).toBe(false);
      expect(service.isDateKeyValid("invalid-date")).toBe(false);
    });

    it("calculates daily streaks correctly", () => {
      // First play
      const streak1 = service.calculateNextStreak(
        { currentStreak: 0, maxStreak: 0 },
        "2026-08-15"
      );
      expect(streak1.currentStreak).toBe(1);
      expect(streak1.maxStreak).toBe(1);

      // Consecutive day (Aug 16)
      const streak2 = service.calculateNextStreak(streak1, "2026-08-16");
      expect(streak2.currentStreak).toBe(2);
      expect(streak2.maxStreak).toBe(2);

      // Consecutive day (Aug 17)
      const streak3 = service.calculateNextStreak(streak2, "2026-08-17");
      expect(streak3.currentStreak).toBe(3);
      expect(streak3.maxStreak).toBe(3);

      // Same day play does not increment
      const streakSame = service.calculateNextStreak(streak3, "2026-08-17");
      expect(streakSame.currentStreak).toBe(3);

      // Broken streak (skip Aug 18, play Aug 19)
      const streakBroken = service.calculateNextStreak(streak3, "2026-08-19");
      expect(streakBroken.currentStreak).toBe(1);
      expect(streakBroken.maxStreak).toBe(3); // Max streak retained!
    });
  });

  describe("Difficulty Service & Configs", () => {
    it("returns correct multipliers and minimum candidates per difficulty", () => {
      expect(difficultyService.getDifficultyMultiplier("easy")).toBe(1.0);
      expect(difficultyService.getDifficultyMultiplier("medium")).toBe(1.5);
      expect(difficultyService.getDifficultyMultiplier("hard")).toBe(2.0);
      expect(difficultyService.getDifficultyMultiplier("expert")).toBe(3.0);

      expect(difficultyService.getMinCandidatesForDifficulty("easy")).toBe(8);
      expect(difficultyService.getMinCandidatesForDifficulty("medium")).toBe(4);
      expect(difficultyService.getMinCandidatesForDifficulty("hard")).toBe(2);
      expect(difficultyService.getMinCandidatesForDifficulty("expert")).toBe(1);
    });

    it("calculates hint penalties progressively", () => {
      const p1 = difficultyService.getHintPenalty("medium", 1);
      const p2 = difficultyService.getHintPenalty("medium", 2);
      expect(p2).toBeGreaterThan(p1);
    });
  });

  describe("Scoring Engine", () => {
    it("computes base score and difficulty multiplier accurately", () => {
      const scoreEasy = ScoringEngine.calculate({
        difficulty: "easy",
        baseScore: 900,
      });
      expect(scoreEasy.baseScore).toBe(900);
      expect(scoreEasy.difficultyMultiplier).toBe(1.0);
      expect(scoreEasy.totalScore).toBe(900);

      const scoreExpert = ScoringEngine.calculate({
        difficulty: "expert",
        baseScore: 900,
      });
      expect(scoreExpert.difficultyMultiplier).toBe(3.0);
      expect(scoreExpert.totalScore).toBe(2700);
    });

    it("applies accuracy bonuses, completion bonuses, and hint penalties", () => {
      const scoreWithBonuses = ScoringEngine.calculate({
        difficulty: "medium",
        baseScore: 900,
        completedBonusCount: 8, // All 8 lines completed in Tic-Tac-Toe
        bonusPerCompletion: 250,
        accuracyPercentage: 100, // 100% accuracy bonus
        hintsUsed: 1,
        currentStreak: 5,
      });

      // Base: 900 + 8*250 = 2900
      // Accuracy bonus: 2900 * 0.2 = 580
      // Multiplier: 1.5 -> (2900 + 580) * 1.5 = 5220
      // Streak bonus: (5 - 1) * 50 = 200
      // Hint penalty: 1 * 50 = 50
      // Total: 5220 + 200 - 50 = 5370
      expect(scoreWithBonuses.baseScore).toBe(2900);
      expect(scoreWithBonuses.accuracyBonus).toBe(580);
      expect(scoreWithBonuses.streakBonus).toBe(200);
      expect(scoreWithBonuses.hintPenalty).toBe(50);
      expect(scoreWithBonuses.totalScore).toBe(5370);
    });
  });
});
