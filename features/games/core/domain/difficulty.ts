/**
 * Game Engine Foundation - Difficulty Engine
 * Data-driven difficulty thresholds, multipliers, and criteria definitions.
 */

import type { GameDifficulty } from "./types";

export interface DifficultyConfig {
  difficulty: GameDifficulty;
  multiplier: number;
  minCandidatesPerIntersection: number;
  maxHintsAllowed: number;
  hintPenaltyBase: number;
  label: string;
  badgeColor: string;
  description: string;
}

export const DIFFICULTY_CONFIGS: Record<GameDifficulty, DifficultyConfig> = {
  easy: {
    difficulty: "easy",
    multiplier: 1.0,
    minCandidatesPerIntersection: 8,
    maxHintsAllowed: 3,
    hintPenaltyBase: 25,
    label: "Easy",
    badgeColor: "emerald",
    description: "Top-tier European mega clubs and popular football nations. Abundant valid choices.",
  },
  medium: {
    difficulty: "medium",
    multiplier: 1.5,
    minCandidatesPerIntersection: 4,
    maxHintsAllowed: 2,
    hintPenaltyBase: 50,
    label: "Medium",
    badgeColor: "amber",
    description: "Diverse European clubs, top 25 nations, and broad position criteria.",
  },
  hard: {
    difficulty: "hard",
    multiplier: 2.0,
    minCandidatesPerIntersection: 2,
    maxHintsAllowed: 2,
    hintPenaltyBase: 75,
    label: "Hard",
    badgeColor: "orange",
    description: "Challenging intersections, historic clubs, and selective player career paths.",
  },
  expert: {
    difficulty: "expert",
    multiplier: 3.0,
    minCandidatesPerIntersection: 1,
    maxHintsAllowed: 1,
    hintPenaltyBase: 100,
    label: "Expert",
    badgeColor: "rose",
    description: "Ultra-rare intersections, niche clubs, and obscure transfers for true football savants.",
  },
};

export function getDifficultyConfig(difficulty: GameDifficulty): DifficultyConfig {
  return DIFFICULTY_CONFIGS[difficulty] || DIFFICULTY_CONFIGS.medium;
}
