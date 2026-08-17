/**
 * Game Engine Foundation - Core Contracts & Interfaces
 * Provider-independent contracts for generation, validation, hints, difficulty, and daily puzzles.
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md
 */

import type {
  GameAnswer,
  GameDifficulty,
  GameQuestion,
  GameSeed,
  GameType,
  Hint,
  ScoreBreakdown,
  SeededGenerationContext,
  ValidationFeedback,
} from "./types";

/**
 * Contract for deterministic game puzzle/board generation.
 */
export interface IGameGenerator<TConfig = unknown, TContent = unknown> {
  readonly gameType: GameType;

  /**
   * Generates a puzzle/board deterministically for the given context.
   */
  generate(context: SeededGenerationContext, config?: TConfig): Promise<GameQuestion<TContent>>;
}

/**
 * Contract for authoritative game answer/move validation.
 */
export interface IAnswerValidator<TPayload = unknown, TResult extends ValidationFeedback = ValidationFeedback> {
  readonly gameType: GameType;

  /**
   * Validates a player answer against domain rules.
   */
  validate(answer: GameAnswer<TPayload>): Promise<TResult>;
}

/**
 * Contract for progressive hint generation.
 */
export interface IHintProvider<TContext = unknown, TData = unknown> {
  readonly gameType: GameType;

  /**
   * Generates next available hint for a given question/cell context.
   */
  generateHint(context: TContext, level: number): Promise<Hint<TData> | null>;
}

/**
 * Contract for difficulty settings and threshold resolutions.
 */
export interface IDifficultyService {
  getDifficultyMultiplier(difficulty: GameDifficulty): number;
  getMinCandidatesForDifficulty(difficulty: GameDifficulty): number;
  getHintPenalty(difficulty: GameDifficulty, hintLevel: number): number;
}

/**
 * Contract for daily challenge generation and date key management.
 */
export interface IDailyChallengeService {
  getDailySeed(date?: Date): string;
  getDailyDateKey(date?: Date): string;
  isDateKeyValid(dateKey: string): boolean;
}

/**
 * Contract for score calculation.
 */
export interface IScoreCalculator<TStats = unknown> {
  calculateScore(params: {
    difficulty: GameDifficulty;
    stats: TStats;
    durationMs?: number;
    hintsUsed?: number;
    currentStreak?: number;
  }): ScoreBreakdown;
}
