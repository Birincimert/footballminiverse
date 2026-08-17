/**
 * FootballMiniverse - Game Engine Foundation Public Interface
 * Authoritative module boundary per docs/handbook/04_ARCHITECTURE.md
 */

// Domain Types
export type {
  GameAnswer,
  GameDefinition,
  GameDifficulty,
  GameMode,
  GameQuestion,
  GameResult,
  GameSeed,
  GameSession,
  GameType,
  Hint,
  HintType,
  ScoreBreakdown,
  SeededGenerationContext,
  SessionStatus,
  StreakInfo,
  ValidationFeedback,
} from "./domain/types";

// Contracts
export type {
  IAnswerValidator,
  IDailyChallengeService,
  IDifficultyService,
  IGameGenerator,
  IHintProvider,
  IScoreCalculator,
} from "./domain/contracts";

// Difficulty Engine
export {
  DIFFICULTY_CONFIGS,
  getDifficultyConfig,
  type DifficultyConfig,
} from "./domain/difficulty";

// Scoring Engine
export {
  ScoringEngine,
  type ScoreCalculationInput,
} from "./domain/scoring";

// Application Services
export {
  DifficultyService,
  difficultyService,
} from "./application/difficulty-service";
export {
  HintService,
  hintService,
} from "./application/hint-service";
export {
  DailyChallengeService,
  dailyChallengeService,
} from "./application/daily-challenge-service";
export {
  GameGenerationService,
  gameGenerationService,
} from "./application/game-generation-service";
export {
  GameValidationService,
  gameValidationService,
} from "./application/game-validation-service";
