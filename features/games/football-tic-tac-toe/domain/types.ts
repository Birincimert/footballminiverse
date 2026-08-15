/**
 * Football Domain & Game Domain Models for Football Tic-Tac-Toe
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md and 09_FOOTBALL_DOMAIN.md
 */

// ==========================================
// 1. CANONICAL FOOTBALL DOMAIN TYPES
// ==========================================

export type PositionCategory = "Goalkeeper" | "Defender" | "Midfielder" | "Forward";

export interface Club {
  id: string;
  name: string;
  shortName: string;
  country: string;
  logoText?: string;
  primaryColor?: string;
}

export interface Country {
  id: string;
  name: string;
  code: string;
  flagEmoji: string;
}

export interface CareerEntry {
  clubId: string;
  clubName: string;
  startYear: number;
  endYear?: number;
}

export interface Player {
  id: string;
  fullName: string;
  displayName: string;
  knownAs?: string;
  nationality: Country;
  positionCategory: PositionCategory;
  specificPosition: string;
  clubsPlayedFor: string[]; // Club IDs
  trophiesWon?: string[];
  avatarInitial?: string;
}

// ==========================================
// 2. GAME CRITERIA & BOARD DOMAIN TYPES
// ==========================================

export type CriterionType = "CLUB" | "NATIONALITY" | "TROPHY";

export interface Criterion {
  id: string;
  type: CriterionType;
  label: string;
  sublabel?: string;
  value: string; // clubId or countryCode or trophyKey
  badgeIcon?: string;
}

export interface GridCell {
  row: number;
  col: number;
  rowCriterion: Criterion;
  colCriterion: Criterion;
  occupiedBy: Player | null;
  status: "EMPTY" | "OCCUPIED" | "CORRECT_ANIMATING";
}

export interface BoardConfig {
  id: string;
  title: string;
  description: string;
  rowCriteria: [Criterion, Criterion, Criterion];
  colCriteria: [Criterion, Criterion, Criterion];
}

// ==========================================
// 3. GAME SESSION & STATE TYPES
// ==========================================

export type SessionStatus = "INITIALIZED" | "RUNNING" | "COMPLETED";

export interface MoveAttempt {
  timestamp: number;
  row: number;
  col: number;
  player: Player;
  isValid: boolean;
  rejectionReason?: string;
}

export interface GameStats {
  totalAttempts: number;
  correctMoves: number;
  incorrectMoves: number;
  score: number;
  completedLines: number;
  accuracy: number | null;
}

export interface TicTacToeSession {
  sessionId: string;
  gameId: "football-tic-tac-toe";
  status: SessionStatus;
  startedAt: number;
  completedAt?: number;
  boardConfig: BoardConfig;
  grid: GridCell[][];
  moveHistory: MoveAttempt[];
  stats: GameStats;
}
