/**
 * Guess the Player Difficulty Settings & Configuration
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md
 */

import type { GameDifficulty } from "../../core";

export interface GuessThePlayerDifficultyConfig {
  difficulty: GameDifficulty;
  displayName: string;
  maxAttempts: number;
  minClubsInCareer: number;
  minMarketValueEur: number;
  minHighestMarketValueEur: number;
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
    minClubsInCareer: 1,
    minMarketValueEur: 0,
    minHighestMarketValueEur: 0,
    initialCluesUnlocked: 2,
    initialCareerClubsRevealed: 1,
    scoreMultiplier: 1.0,
    speedBonusMaxSeconds: 60,
  },
  medium: {
    difficulty: "medium",
    displayName: "Medium",
    maxAttempts: 5,
    minClubsInCareer: 2,
    minMarketValueEur: 0,
    minHighestMarketValueEur: 0,
    initialCluesUnlocked: 2,
    initialCareerClubsRevealed: 1,
    scoreMultiplier: 1.25,
    speedBonusMaxSeconds: 50,
  },
  hard: {
    difficulty: "hard",
    displayName: "Hard",
    maxAttempts: 5,
    minClubsInCareer: 2,
    minMarketValueEur: 0,
    minHighestMarketValueEur: 0,
    initialCluesUnlocked: 1,
    initialCareerClubsRevealed: 0,
    scoreMultiplier: 1.5,
    speedBonusMaxSeconds: 45,
  },
  expert: {
    difficulty: "expert",
    displayName: "Expert",
    maxAttempts: 4,
    minClubsInCareer: 3,
    minMarketValueEur: 0,
    minHighestMarketValueEur: 0,
    initialCluesUnlocked: 1,
    initialCareerClubsRevealed: 0,
    scoreMultiplier: 2.0,
    speedBonusMaxSeconds: 40,
  },
};

export function getGuessDifficultyConfig(difficulty: GameDifficulty): GuessThePlayerDifficultyConfig {
  return GUESS_THE_PLAYER_DIFFICULTIES[difficulty] || GUESS_THE_PLAYER_DIFFICULTIES.medium;
}
