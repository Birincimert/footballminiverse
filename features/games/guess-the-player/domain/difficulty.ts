/**
 * Guess the Player Difficulty Settings & Configuration
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md
 * Difficulty tiers are grounded in the Player Popularity Scoring Engine.
 */

import type { GameDifficulty } from "../../core";

export interface GuessThePlayerDifficultyConfig {
  difficulty: GameDifficulty;
  displayName: string;
  maxAttempts: number;
  minPopularity: number;
  maxPopularity: number;
  minClubsInCareer: number;
  initialCluesUnlocked: number; // Number of clue cards visible at start
  initialCareerClubsRevealed: number; // How many career clubs are visible at start
  scoreMultiplier: number;
  speedBonusMaxSeconds: number;
}

export const GUESS_THE_PLAYER_DIFFICULTIES: Record<GameDifficulty, GuessThePlayerDifficultyConfig> = {
  easy: {
    difficulty: "easy",
    displayName: "Easy",
    maxAttempts: 6,
    minPopularity: 60,
    maxPopularity: 100,
    minClubsInCareer: 1,
    initialCluesUnlocked: 2,
    initialCareerClubsRevealed: 1,
    scoreMultiplier: 1.0,
    speedBonusMaxSeconds: 60,
  },
  medium: {
    difficulty: "medium",
    displayName: "Medium",
    maxAttempts: 5,
    minPopularity: 40,
    maxPopularity: 59,
    minClubsInCareer: 1,
    initialCluesUnlocked: 2,
    initialCareerClubsRevealed: 1,
    scoreMultiplier: 1.25,
    speedBonusMaxSeconds: 50,
  },
  hard: {
    difficulty: "hard",
    displayName: "Hard",
    maxAttempts: 5,
    minPopularity: 20,
    maxPopularity: 39,
    minClubsInCareer: 1,
    initialCluesUnlocked: 1,
    initialCareerClubsRevealed: 0,
    scoreMultiplier: 1.5,
    speedBonusMaxSeconds: 45,
  },
  expert: {
    difficulty: "expert",
    displayName: "Expert",
    maxAttempts: 4,
    minPopularity: 0,
    maxPopularity: 19,
    minClubsInCareer: 1,
    initialCluesUnlocked: 1,
    initialCareerClubsRevealed: 0,
    scoreMultiplier: 2.0,
    speedBonusMaxSeconds: 40,
  },
};

export function getGuessDifficultyConfig(difficulty: GameDifficulty): GuessThePlayerDifficultyConfig {
  return GUESS_THE_PLAYER_DIFFICULTIES[difficulty] || GUESS_THE_PLAYER_DIFFICULTIES.medium;
}
