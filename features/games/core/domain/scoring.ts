/**
 * Game Engine Foundation - Scoring Engine
 * Pure mathematical scoring model with accuracy, speed, streak, and penalty modifiers.
 */

import type { GameDifficulty, ScoreBreakdown } from "./types";
import { getDifficultyConfig } from "./difficulty";

export interface ScoreCalculationInput {
  difficulty: GameDifficulty;
  baseScore: number;
  accuracyPercentage?: number | null;
  durationMs?: number;
  targetDurationMs?: number;
  hintsUsed?: number;
  currentStreak?: number;
  completedBonusCount?: number;
  bonusPerCompletion?: number;
}

export class ScoringEngine {
  /**
   * Authoritatively computes a structured score breakdown.
   */
  static calculate(input: ScoreCalculationInput): ScoreBreakdown {
    const config = getDifficultyConfig(input.difficulty);
    const diffMultiplier = config.multiplier;

    // 1. Base Score with completed bonuses (e.g. line completion bonuses in Tic-Tac-Toe)
    const completionBonus = (input.completedBonusCount ?? 0) * (input.bonusPerCompletion ?? 0);
    const rawBase = Math.max(0, input.baseScore + completionBonus);

    // 2. Accuracy Bonus (up to 20% bonus for 100% accuracy)
    let accuracyBonus = 0;
    if (input.accuracyPercentage != null && input.accuracyPercentage > 0) {
      accuracyBonus = Math.round(rawBase * (input.accuracyPercentage / 100) * 0.2);
    }

    // 3. Speed Bonus (if completed within target duration)
    let speedBonus = 0;
    if (
      input.durationMs != null &&
      input.targetDurationMs != null &&
      input.durationMs > 0 &&
      input.durationMs < input.targetDurationMs
    ) {
      const savedRatio = (input.targetDurationMs - input.durationMs) / input.targetDurationMs;
      speedBonus = Math.round(rawBase * Math.min(savedRatio, 0.5) * 0.25);
    }

    // 4. Streak Bonus (e.g., +50 points per day in streak up to 500)
    let streakBonus = 0;
    if (input.currentStreak != null && input.currentStreak > 1) {
      streakBonus = Math.min((input.currentStreak - 1) * 50, 500);
    }

    // 5. Hint Penalty
    const hintsUsed = input.hintsUsed ?? 0;
    const hintPenalty = hintsUsed * config.hintPenaltyBase;

    // 6. Total score calculation
    const weightedScore = Math.round((rawBase + accuracyBonus + speedBonus) * diffMultiplier);
    const totalScore = Math.max(0, weightedScore + streakBonus - hintPenalty);

    return {
      baseScore: rawBase,
      difficultyMultiplier: diffMultiplier,
      accuracyBonus,
      speedBonus,
      streakBonus,
      hintPenalty,
      totalScore,
    };
  }
}
