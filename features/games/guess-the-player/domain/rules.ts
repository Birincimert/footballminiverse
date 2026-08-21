/**
 * Guess the Player Domain Rules & Scoring Logic
 * Pure deterministic functions following docs/handbook/08_GAME_ENGINE.md
 */

import type { GameDifficulty, ScoreBreakdown } from "../../core";
import { getGuessDifficultyConfig } from "./difficulty";
import type {
  CareerPathClubStep,
  ClueItem,
  GuessProximityFeedback,
  GuessTargetPlayerDto,
} from "./types";

// ==========================================
// 1. PROXIMITY EVALUATION
// ==========================================

export interface GuessedPlayerCandidateInput {
  id: string;
  displayName: string;
  fullName: string;
  avatarUrl?: string | null;
  nationalityId: string;
  nationalityName?: string;
  nationalityCode?: string;
  nationalityFlagEmoji?: string;
  positionCategory: string;
  specificPosition?: string;
  dateOfBirth?: Date | string | null;
  currentClubName?: string;
  clubIds?: string[];
  competitionIds?: string[];
}

export function evaluateGuessProximity(
  guessed: GuessedPlayerCandidateInput,
  target: GuessTargetPlayerDto,
  targetClubIds: string[] = [],
  targetCompetitionIds: string[] = []
): GuessProximityFeedback {
  const isCorrect = guessed.id === target.id || guessed.id.toLowerCase() === target.slug.toLowerCase();

  // 1. Same Nationality
  const targetNatId = target.nationality.id.toLowerCase();
  const targetNatCode = target.nationality.code.toLowerCase();
  const guessedNatId = guessed.nationalityId.toLowerCase();
  const guessedNatCode = (guessed.nationalityCode || "").toLowerCase();
  const isSameNationality =
    guessedNatId === targetNatId ||
    (guessedNatCode.length > 0 && guessedNatCode === targetNatCode);

  // 2. Same Position Category
  const isSamePosition =
    guessed.positionCategory.toLowerCase() === target.positionCategory.toLowerCase();

  // 3. Same Era (Birth year within ±3 years)
  let isSameEra = false;
  const guessedBirthYear = guessed.dateOfBirth
    ? new Date(guessed.dateOfBirth).getFullYear()
    : null;
  const targetBirthYear = target.birthYear || (target.dateOfBirth ? new Date(target.dateOfBirth).getFullYear() : null);

  if (guessedBirthYear && targetBirthYear && !isNaN(guessedBirthYear) && !isNaN(targetBirthYear)) {
    isSameEra = Math.abs(guessedBirthYear - targetBirthYear) <= 3;
  }

  // 4. Shared Club (Played for at least 1 identical club)
  const guessedClubs = new Set((guessed.clubIds || []).map((c) => c.toLowerCase()));
  const normalizedTargetClubs = targetClubIds.map((c) => c.toLowerCase());
  const hasSharedClub = normalizedTargetClubs.some((tc) => guessedClubs.has(tc));

  // 5. Shared Competition / League
  const guessedComps = new Set((guessed.competitionIds || []).map((c) => c.toLowerCase()));
  const normalizedTargetComps = targetCompetitionIds.map((c) => c.toLowerCase());
  const hasSharedCompetition = normalizedTargetComps.some((tc) => guessedComps.has(tc));

  // 6. Similarity Score Computation (0 to 100)
  let similarityScore = 0;
  if (isCorrect) {
    similarityScore = 100;
  } else {
    if (isSameNationality) similarityScore += 35;
    if (isSamePosition) similarityScore += 25;
    if (isSameEra) similarityScore += 20;
    if (hasSharedClub) similarityScore += 20;
  }

  return {
    guessedPlayer: {
      id: guessed.id,
      displayName: guessed.displayName,
      fullName: guessed.fullName,
      avatarUrl: guessed.avatarUrl,
      avatarInitial: (guessed.displayName || guessed.fullName || "FB").slice(0, 2).toUpperCase(),
      nationality: {
        id: guessed.nationalityId,
        name: guessed.nationalityName || "International",
        code: guessed.nationalityCode || "GL",
        flagEmoji: guessed.nationalityFlagEmoji || "🌐",
      },
      positionCategory: guessed.positionCategory,
      specificPosition: guessed.specificPosition,
      currentClubName: guessed.currentClubName,
    },
    isCorrect,
    isSameNationality,
    isSamePosition,
    isSameEra,
    hasSharedClub,
    hasSharedCompetition,
    similarityScore,
  };
}

// ==========================================
// 2. PROGRESSIVE CLUE & CAREER UNLOCKING
// ==========================================

/**
 * Derives the progressive clue state and career timeline reveal for a given attempt count.
 */
export function deriveProgressionState(
  allClues: ClueItem[],
  fullCareerTimeline: CareerPathClubStep[],
  attemptsUsed: number,
  difficulty: GameDifficulty
): {
  unlockedClues: ClueItem[];
  careerPath: CareerPathClubStep[];
} {
  const config = getGuessDifficultyConfig(difficulty);
  const totalClues = allClues.length;

  // Calculate how many clues should be unlocked at current attempt:
  // Base initial clues + 1 new clue per incorrect attempt (capped at totalClues)
  const cluesToUnlock = Math.min(
    totalClues,
    config.initialCluesUnlocked + attemptsUsed
  );

  const unlockedClues: ClueItem[] = allClues.map((clue, index) => ({
    ...clue,
    isUnlocked: index < cluesToUnlock,
    unlockedAtAttempt: index < cluesToUnlock ? Math.max(0, index - config.initialCluesUnlocked + 1) : undefined,
  }));

  // Calculate career timeline step reveals:
  // Total career steps (e.g. 4 clubs)
  const totalSteps = fullCareerTimeline.length;
  // Step 0: reveals config.initialCareerClubsRevealed (e.g. 1 club)
  // Step 1+: reveals +1 club per attempt
  const stepsToReveal = Math.min(
    totalSteps,
    config.initialCareerClubsRevealed + attemptsUsed
  );

  const careerPath: CareerPathClubStep[] = fullCareerTimeline.map((step, index) => {
    const isRevealed = index < stepsToReveal;
    if (isRevealed) {
      return { ...step, isHidden: false };
    }
    // Return masked placeholder
    return {
      stepIndex: step.stepIndex,
      clubId: `hidden_${step.stepIndex}`,
      clubName: "???",
      clubShortName: "???",
      clubLogoUrl: null,
      startYear: step.startYear,
      endYear: step.endYear,
      isCurrent: step.isCurrent,
      isLoan: step.isLoan,
      isHidden: true,
    };
  });

  return {
    unlockedClues,
    careerPath,
  };
}

// ==========================================
// 3. DETERMINISTIC SCORE CALCULATION
// ==========================================

export interface GuessScoreInput {
  difficulty: GameDifficulty;
  attemptsUsed: number;
  maxAttempts: number;
  isSolved: boolean;
  durationMs?: number;
  hintsUsed?: number;
  currentStreak?: number;
}

export function calculateGuessThePlayerScore(input: GuessScoreInput): ScoreBreakdown {
  const {
    difficulty,
    attemptsUsed,
    isSolved,
    durationMs = 0,
    hintsUsed = 0,
    currentStreak = 0,
  } = input;

  if (!isSolved) {
    return {
      baseScore: 0,
      difficultyMultiplier: 1.0,
      accuracyBonus: 0,
      speedBonus: 0,
      streakBonus: 0,
      hintPenalty: 0,
      totalScore: 0,
    };
  }

  const config = getGuessDifficultyConfig(difficulty);
  const baseScore = 1000;

  // 1. Attempt Efficiency / Accuracy Bonus
  // Attempt 1: 1500, Attempt 2: 1000, Attempt 3: 600, Attempt 4: 300, Attempt 5: 100, Attempt 6: 0
  const efficiencyBonuses = [1500, 1000, 600, 300, 100, 0];
  const attemptIndex = Math.max(0, attemptsUsed - 1);
  const accuracyBonus = efficiencyBonuses[Math.min(attemptIndex, efficiencyBonuses.length - 1)] || 0;

  // 2. Speed Bonus: Linear decay within speed window
  const maxSpeedMs = config.speedBonusMaxSeconds * 1000;
  let speedBonus = 0;
  if (durationMs > 0 && durationMs < maxSpeedMs) {
    const ratio = (maxSpeedMs - durationMs) / maxSpeedMs;
    speedBonus = Math.round(ratio * 500);
  }

  // 3. Hint Penalty
  const hintPenalty = hintsUsed * 100;

  // 4. Subtotal with Multiplier
  const rawSubtotal = Math.max(0, baseScore + accuracyBonus + speedBonus - hintPenalty);
  const multipliedSubtotal = Math.round(rawSubtotal * config.scoreMultiplier);

  // 5. Streak Bonus: +50 per day up to 500
  const streakBonus = Math.min(500, currentStreak * 50);

  const totalScore = multipliedSubtotal + streakBonus;

  return {
    baseScore,
    difficultyMultiplier: config.scoreMultiplier,
    accuracyBonus,
    speedBonus,
    streakBonus,
    hintPenalty,
    totalScore,
  };
}
