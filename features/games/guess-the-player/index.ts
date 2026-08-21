/**
 * Guess the Player - Public Feature Module Interface
 * Authoritative module boundary per docs/handbook/04_ARCHITECTURE.md
 */

// Domain Types
export type {
  CareerPathClubStep,
  ClueItem,
  ClueType,
  GuessAttempt,
  GuessProximityFeedback,
  GuessTargetPlayerDto,
  GuessThePlayerClientDto,
  GuessThePlayerQuestionContent,
  GuessThePlayerSession,
  GuessThePlayerStats,
} from "./domain/types";

// Difficulty
export {
  GUESS_THE_PLAYER_DIFFICULTIES,
  getGuessDifficultyConfig,
  type GuessThePlayerDifficultyConfig,
} from "./domain/difficulty";

// Popularity Scoring & Flag Utilities
export {
  calculatePlayerPopularityScore,
  getUnicodeFlagEmoji,
  TIER_1_SUPERCLUBS,
  TIER_2_BIGCLUBS,
  type PopularitySignals,
} from "./domain/popularity";

// Rules & Scoring
export {
  calculateGuessThePlayerScore,
  deriveProgressionState,
  evaluateGuessProximity,
  type GuessedPlayerCandidateInput,
  type GuessScoreInput,
} from "./domain/rules";

// Application Services
export {
  GuessThePlayerGenerator,
  type GeneratedPlayerGamePackage,
  type GuessThePlayerGeneratorOptions,
} from "./application/guess-the-player-generator";

export {
  GuessThePlayerValidator,
  type GuessAnswerPayload,
  type GuessValidationResult,
} from "./application/guess-the-player-validator";

export {
  GuessThePlayerService,
  type SubmitGuessServiceResult,
} from "./application/guess-the-player-service";

// Presentation Components
export { GuessThePlayerGame } from "./components/GuessThePlayerGame";
export { PlayerRevealCard } from "./components/PlayerRevealCard";
