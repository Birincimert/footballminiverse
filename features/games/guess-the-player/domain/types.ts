/**
 * Guess the Player Domain Types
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
// 1. CLUE TYPES & VALUE OBJECTS
// ==========================================

export type ClueType =
  | "NATIONALITY"
  | "POSITION_FOOT"
  | "BIRTH_ERA"
  | "HONORS_WON"
  | "CAREER_PATH"
  | "COMPETITIONS_PLAYED"
  | "MARKET_VALUE_PEAK"
  | "CAREER_FACT";

export interface ClueItem {
  id: string;
  type: ClueType;
  level: number; // 1 to totalClues
  titleKey: string;
  label: string;
  sublabel?: string;
  badgeIcon?: string;
  isUnlocked: boolean;
  unlockedAtAttempt?: number;
  metadata?: {
    countryCode?: string;
    flagEmoji?: string;
    positionCategory?: string;
    specificPosition?: string;
    preferredFoot?: string;
    birthYear?: number;
    age?: number;
    marketValueEur?: number;
    trophiesCount?: number;
    clubsCount?: number;
    capsCount?: number;
    [key: string]: unknown;
  };
}

// ==========================================
// 2. CAREER PATH TIMELINE STEP
// ==========================================

export interface CareerPathClubStep {
  stepIndex: number;
  clubId: string;
  clubName: string;
  clubShortName?: string;
  clubLogoUrl?: string | null;
  startYear: number;
  endYear?: number | null;
  isCurrent?: boolean;
  isLoan?: boolean;
  isHidden: boolean; // Masked as "[???]" until unlocked
}

// ==========================================
// 3. CANDIDATE & TARGET PLAYER DTOs
// ==========================================

export interface GuessTargetPlayerDto {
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
  specificPosition?: string;
  preferredFoot?: string;
  dateOfBirth?: string | null;
  birthYear?: number | null;
  currentClubName?: string | null;
  currentClubId?: string | null;
  marketValueEur?: number | null;
  highestMarketValueEur?: number | null;
  isRetired?: boolean;
  careerTimeline: CareerPathClubStep[];
  honors: Array<{
    competitionName: string;
    season: number;
    honorType: string;
  }>;
  honorsSummary: string[];
  totalClubs: number;
}

// ==========================================
// 4. GUESS ATTEMPT & PROXIMITY FEEDBACK
// ==========================================

export interface GuessProximityFeedback {
  guessedPlayer: {
    id: string;
    displayName: string;
    fullName: string;
    avatarUrl?: string | null;
    avatarInitial?: string;
    nationality: {
      id: string;
      name: string;
      code: string;
      flagEmoji: string;
    };
    positionCategory: string;
    specificPosition?: string;
    currentClubName?: string;
  };
  isCorrect: boolean;
  isSameNationality: boolean;
  isSamePosition: boolean;
  isSameEra: boolean; // Birth year within ±3 years
  hasSharedClub: boolean; // Played for at least 1 of target player's clubs
  hasSharedCompetition: boolean; // Played in same league or continental comp
}

export interface GuessAttempt {
  attemptNumber: number;
  timestamp: number;
  player: {
    id: string;
    displayName: string;
    fullName: string;
    avatarUrl?: string | null;
    nationality: {
      name: string;
      code: string;
      flagEmoji: string;
    };
    positionCategory: string;
  };
  feedback: GuessProximityFeedback;
  isCorrect: boolean;
}

// ==========================================
// 5. STATS & SCORE BREAKDOWN
// ==========================================

export interface GuessThePlayerStats {
  attemptsUsed: number;
  maxAttempts: number;
  isSolved: boolean;
  isGameOver: boolean;
  startedAt: number;
  completedAt?: number;
  durationMs: number;
  score: ScoreBreakdown;
  cluesRevealedCount: number;
}

// ==========================================
// 6. SESSION & QUESTION MODEL
// ==========================================

export interface GuessThePlayerQuestionContent {
  questionId: string;
  seed: GameSeed;
  difficulty: GameDifficulty;
  mode: GameMode;
  maxAttempts: number;
  totalClues: number;
  initialUnlockedClues: ClueItem[];
  initialCareerPath: CareerPathClubStep[];
  // Target player is kept private inside server domain/state and omitted in client DTO
}

export interface GuessThePlayerSession {
  sessionId: string;
  gameType: "guess-the-player";
  mode: GameMode;
  difficulty: GameDifficulty;
  seed: GameSeed;
  status: SessionStatus;
  startedAt: number;
  completedAt?: number;
  maxAttempts: number;
  targetPlayer: GuessTargetPlayerDto;
  allClues: ClueItem[];
  unlockedClues: ClueItem[];
  careerPath: CareerPathClubStep[];
  attempts: GuessAttempt[];
  stats: GuessThePlayerStats;
  hintsUsed: number;
}

// Client-Safe Puzzle DTO
export interface GuessThePlayerClientDto {
  questionId: string;
  sessionId: string;
  sessionToken: string;
  seed: GameSeed;
  difficulty: GameDifficulty;
  mode: GameMode;
  maxAttempts: number;
  currentAttempt: number;
  totalClues: number;
  unlockedClues: ClueItem[];
  careerPath: CareerPathClubStep[];
  attempts: GuessAttempt[];
  isCompleted: boolean;
  isVictory?: boolean;
  targetPlayer?: GuessTargetPlayerDto; // ONLY populated when game ends!
  stats?: GuessThePlayerStats; // ONLY populated when game ends!
}
