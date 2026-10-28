/**
 * Game Engine Foundation - Core Domain Types
 * Unified model definitions for FootballMiniverse minigame ecosystem.
 * Strict adherence to docs/handbook/04_ARCHITECTURE.md and 08_GAME_ENGINE.md
 */

// ==========================================
// 1. GAME IDENTIFICATION & METADATA
// ==========================================

export type GameType =
  | "football-tic-tac-toe"
  | "guess-the-player"
  | "football-wordle"
  | "career-path"
  | "lineup-guess"
  | "player-connections"
  | "random-challenge"
  | "pack-opening"
  | "daily-challenge";

export type GameDifficulty = "easy" | "medium" | "hard" | "expert";

export type GameMode = "single-player" | "local-multiplayer" | "daily" | "timed" | "challenge" | "practice";

export interface GameDefinition {
  id: GameType;
  slug: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  iconName: string;
  supportedDifficulties: GameDifficulty[];
  supportedModes: GameMode[];
  isAvailable: boolean;
  version: string;
}

// ==========================================
// 2. SEED & RANDOMIZATION
// ==========================================

export type GameSeed = string | number;

export interface SeededGenerationContext {
  seed: GameSeed;
  difficulty: GameDifficulty;
  mode?: GameMode;
  dateKey?: string; // Format: YYYY-MM-DD for daily puzzles
}

// ==========================================
// 3. GAME QUESTION & ANSWER ABSTRACTIONS
// ==========================================

export interface GameQuestion<TContent = unknown> {
  id: string;
  gameType: GameType;
  difficulty: GameDifficulty;
  seed: GameSeed;
  createdAt: number;
  content: TContent;
}

export interface GameAnswer<TPayload = unknown> {
  questionId: string;
  timestamp: number;
  payload: TPayload;
}

export interface ValidationFeedback {
  isValid: boolean;
  message?: string;
  scoreEarned?: number;
  details?: Record<string, unknown>;
}

// ==========================================
// 4. SESSION & LIFECYCLE
// ==========================================

export type SessionStatus = "CREATED" | "INITIALIZED" | "RUNNING" | "COMPLETED" | "ABANDONED";

export interface GameSession<TState = unknown, TStats = unknown> {
  sessionId: string;
  gameType: GameType;
  mode: GameMode;
  difficulty: GameDifficulty;
  seed: GameSeed;
  status: SessionStatus;
  startedAt: number;
  completedAt?: number;
  state: TState;
  stats: TStats;
  hintsUsed: number;
}

// ==========================================
// 5. SCORE, STREAK & RESULTS
// ==========================================

export interface ScoreBreakdown {
  baseScore: number;
  difficultyMultiplier: number;
  accuracyBonus: number;
  speedBonus: number;
  streakBonus: number;
  hintPenalty: number;
  totalScore: number;
}

export interface StreakInfo {
  currentStreak: number;
  maxStreak: number;
  lastPlayedDateKey?: string;
}

export interface GameResult<TStats = unknown> {
  sessionId: string;
  gameType: GameType;
  mode: GameMode;
  difficulty: GameDifficulty;
  seed: GameSeed;
  status: "WON" | "LOST" | "COMPLETED";
  startedAt: number;
  completedAt: number;
  durationMs: number;
  score: ScoreBreakdown;
  stats: TStats;
  streak?: StreakInfo;
}

// ==========================================
// 6. HINT SYSTEM
// ==========================================

export type HintType = "NATIONALITY" | "POSITION" | "ERA" | "CLUB" | "CAREER_STAT" | "LETTER_REVEAL";

export interface Hint<TData = unknown> {
  id: string;
  level: number; // 1: Mild hint, 2: Moderate hint, 3: Strong hint
  type: HintType;
  label: string;
  data: TData;
  scorePenalty: number;
}
