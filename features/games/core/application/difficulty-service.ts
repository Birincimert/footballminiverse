/**
 * Game Engine Foundation - Difficulty Application Service
 */

import type { IDifficultyService } from "../domain/contracts";
import type { GameDifficulty } from "../domain/types";
import { getDifficultyConfig } from "../domain/difficulty";

export class DifficultyService implements IDifficultyService {
  getDifficultyMultiplier(difficulty: GameDifficulty): number {
    return getDifficultyConfig(difficulty).multiplier;
  }

  getMinCandidatesForDifficulty(difficulty: GameDifficulty): number {
    return getDifficultyConfig(difficulty).minCandidatesPerIntersection;
  }

  getHintPenalty(difficulty: GameDifficulty, hintLevel: number): number {
    const config = getDifficultyConfig(difficulty);
    return config.hintPenaltyBase * Math.max(1, hintLevel);
  }
}

export const difficultyService = new DifficultyService();
