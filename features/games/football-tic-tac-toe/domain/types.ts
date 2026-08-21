/**
 * Football Tic-Tac-Toe Domain Types
 * Strict adherence to docs/handbook/04_ARCHITECTURE.md, 08_GAME_ENGINE.md, and 09_FOOTBALL_DOMAIN.md
 */

import type {
  GameDifficulty,
  GameMode,
  GameSeed,
  ScoreBreakdown,
  SessionStatus,
} from "../../core";

// ==========================================
// 1. CANONICAL CRITERIA TYPES
// ==========================================

export type CriterionType =
  | "CLUB"
  | "NATIONALITY"
  | "COMPETITION"
  | "TROPHY";

export interface CellCriterion {
  id: string;
  type: CriterionType;
  label: string;
  sublabel?: string;
  value: string; // club slug/id, nationality code/id, or competition id
  badgeIcon?: string;
  metadata?: {
    countryCode?: string;
    flagEmoji?: string;
    primaryColor?: string;
    competitionType?: string;
    domesticCompetitionId?: string;
    honorRequirement?: "PLAYED" | "WINNER";
  };
}

// ==========================================
// 2. CANDIDATE PLAYER DTO (Client Safe)
// ==========================================

export interface CandidatePlayerDto {
  id: string;
  fullName: string;
  displayName: string;
  slug: string;
  avatarUrl?: string | null;
  avatarInitial?: string;
  nationality: {
    id: string;
    name: string;
    code: string;
    flagEmoji: string;
  };
  positionCategory: string;
  specificPosition: string;
  clubsPlayedFor?: string[];
}

// ==========================================
// 3. GRID & BOARD DOMAIN TYPES
// ==========================================

export type CellStatus = "EMPTY" | "OCCUPIED" | "CORRECT_ANIMATING";

export interface GridCell {
  row: number;
  col: number;
  rowCriterion: CellCriterion;
  colCriterion: CellCriterion;
  occupiedBy: CandidatePlayerDto | null;
  status: CellStatus;
  candidateCountEstimate?: number;
}

export interface TicTacToeBoard {
  id: string;
  title: string;
  description: string;
  seed: GameSeed;
  difficulty: GameDifficulty;
  rowCriteria: [CellCriterion, CellCriterion, CellCriterion];
  colCriteria: [CellCriterion, CellCriterion, CellCriterion];
  grid: GridCell[][];
  totalPossibleSolutions?: number;
}

// ==========================================
// 4. MOVE & STATS
// ==========================================

export type TicTacToeValidationCode =
  | "MOVE_VALID"
  | "PLAYER_NOT_SELECTED"
  | "PLAYER_NOT_FOUND"
  | "PLAYER_NOT_AT_CLUB"
  | "PLAYER_NOT_NATIONALITY"
  | "PLAYER_NOT_IN_COMPETITION"
  | "PLAYER_NOT_WON_COMPETITION"
  | "PLAYER_NOT_TROPHY"
  | "CELL_ALREADY_OCCUPIED"
  | "DUPLICATE_PLAYER"
  | "INVALID_COORDINATES"
  | "CELL_NOT_FOUND";

export interface TicTacToeMove {
  timestamp: number;
  row: number;
  col: number;
  player: CandidatePlayerDto;
  isValid: boolean;
  code?: TicTacToeValidationCode;
  params?: Record<string, string | number>;
  rejectionReason?: string;
}

export interface TicTacToeStats {
  totalAttempts: number;
  correctMoves: number;
  incorrectMoves: number;
  score: ScoreBreakdown;
  completedLines: number;
  accuracy: number | null;
  claimedCount: number;
}

// ==========================================
// 5. SESSION MODEL
// ==========================================

export interface TicTacToeSession {
  sessionId: string;
  gameType: "football-tic-tac-toe";
  mode: GameMode;
  difficulty: GameDifficulty;
  seed: GameSeed;
  status: SessionStatus;
  startedAt: number;
  completedAt?: number;
  board: TicTacToeBoard;
  moveHistory: TicTacToeMove[];
  stats: TicTacToeStats;
  hintsUsed: number;
}
