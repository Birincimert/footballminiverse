/**
 * Guess the Player Domain Types
 * Strict adherence to docs/handbook/04_ARCHITECTURE.md, 08_GAME_ENGINE.md, and 09_FOOTBALL_DOMAIN.md
 */

import type {
  GameDifficulty,
  GameMode,
  GameSeed,
  GameType,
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
  | "CURRENT_CLUB"
  | "HONORS_WON"
  | "CAREER_PATH"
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
    currentClubName?: string;
    currentClubId?: string;
    isCurrentClub?: boolean;
    isRetired?: boolean;
    marketValueEur?: number;
    highestMarketValueEur?: number;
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
  popularityScore?: number;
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
  isCorrect: boolean;
  isSameNationality: boolean;
  isSamePosition: boolean;
  isSameEra: boolean; // Birth year within ±3 years
  hasSharedClub: boolean; // Guessed player played for at least 1 club target played for
  hasSharedCompetition?: boolean; // Guessed player played in same domestic/international comp
  similarityScore: number; // 0 to 100 proximity score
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
}

export interface GuessAttempt {
  attemptNumber: number;
  player: {
    id: string;
    displayName: string;
    fullName: string;
    avatarUrl?: string | null;
    nationality: {
      id: string;
      name: string;
      code: string;
      flagEmoji: string;
    };
    positionCategory: string;
    specificPosition?: string;
  };
  isCorrect: boolean;
  feedback: GuessProximityFeedback;
  timestamp: number;
}

// ==========================================
// 5. SESSION STATS & COMPLETION DTO
// ==========================================

export interface GuessThePlayerStats {
  isSolved: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  score?: ScoreBreakdown;
  startedAt: number;
  completedAt?: number;
  durationMs?: number;
  isGameOver?: boolean;
  cluesRevealedCount?: number;
}

// ==========================================
// 6. QUESTION CONTENT (ENGINE CONTRACT)
// ==========================================

export interface GuessThePlayerQuestionContent {
  targetPlayerId: string;
  initialUnlockedClues: ClueItem[];
  allClues: ClueItem[];
  careerPath: CareerPathClubStep[];
  fullCareerTimeline: CareerPathClubStep[];
  difficulty: GameDifficulty;
  maxAttempts: number;
  popularityScore?: number;
}

// ==========================================
// 7. CLIENT-SAFE DTO (STRICT ANTI-LEAK)
// ==========================================

export interface GuessThePlayerClientDto {
  questionId?: string;
  sessionId: string;
  sessionToken?: string;
  seed: GameSeed;
  difficulty: GameDifficulty;
  mode: GameMode;
  maxAttempts: number;
  currentAttempt: number;
  totalClues?: number;
  unlockedClues: ClueItem[];
  careerPath: CareerPathClubStep[];
  attempts: GuessAttempt[];
  isCompleted: boolean;
  isVictory?: boolean;
  stats?: GuessThePlayerStats;
  // targetPlayer MUST NEVER be exposed until game is completed!
  targetPlayer?: GuessTargetPlayerDto;
}

// ==========================================
// 8. SERVER SESSION STATE
// ==========================================

export interface GuessThePlayerSession {
  sessionId: string;
  gameType?: GameType;
  seed: GameSeed;
  difficulty: GameDifficulty;
  mode: GameMode;
  status: SessionStatus;
  maxAttempts: number;
  currentAttempt: number;
  targetPlayer: GuessTargetPlayerDto;
  allClues: ClueItem[];
  unlockedClues: ClueItem[];
  careerPath: CareerPathClubStep[];
  fullCareerTimeline: CareerPathClubStep[];
  attempts: GuessAttempt[];
  startedAt: number;
  completedAt?: number;
  scoreBreakdown?: ScoreBreakdown;
  hintsUsed?: number;
  stats: GuessThePlayerStats;
}
