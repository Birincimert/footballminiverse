/**
 * Application Service for Guess the Player
 * Coordinates session generation, guess evaluation, progressive reveals, and score calculation.
 * Decoupled from React and presentation frameworks.
 */

import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import { calculateGuessThePlayerScore, deriveProgressionState } from "../domain/rules";
import type {
  GuessAttempt,
  GuessThePlayerClientDto,
  GuessThePlayerSession,
} from "../domain/types";
import { GuessThePlayerGenerator } from "./guess-the-player-generator";
import { GuessThePlayerValidator } from "./guess-the-player-validator";

export interface SubmitGuessServiceResult {
  session: GuessThePlayerSession;
  clientDto: GuessThePlayerClientDto;
  isSuccess: boolean;
  message: string;
  isGameOver: boolean;
  isVictory: boolean;
}

export class GuessThePlayerService {
  constructor(
    private readonly generator: GuessThePlayerGenerator,
    private readonly validator: GuessThePlayerValidator
  ) {}

  /**
   * Initializes a new deterministic game session and returns client-safe DTO.
   */
  async createSession(params: {
    difficulty?: GameDifficulty;
    seed?: GameSeed;
    mode?: GameMode;
    dateKey?: string;
  } = {}): Promise<{ session: GuessThePlayerSession; clientDto: GuessThePlayerClientDto }> {
    const difficulty: GameDifficulty = params.difficulty || "medium";
    const mode: GameMode = params.mode || "single-player";
    const seed = params.seed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const pkg = await this.generator.generateGamePackage({
      seed,
      difficulty,
      mode,
      dateKey: params.dateKey,
    });

    const sessionId = `gtp_sess_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const sessionToken = Buffer.from(
      JSON.stringify({
        sessionId,
        targetPlayerId: pkg.targetPlayer.id,
        seed,
        difficulty,
        mode,
        startedAt: Date.now(),
      })
    ).toString("base64");

    const session: GuessThePlayerSession = {
      sessionId,
      gameType: "guess-the-player",
      mode,
      difficulty,
      seed,
      status: "RUNNING",
      startedAt: Date.now(),
      maxAttempts: pkg.question.content.maxAttempts,
      currentAttempt: 0,
      targetPlayer: pkg.targetPlayer,
      allClues: pkg.allClues,
      unlockedClues: pkg.question.content.initialUnlockedClues,
      careerPath: pkg.question.content.careerPath,
      fullCareerTimeline: pkg.fullCareerTimeline,
      attempts: [],
      stats: {
        attemptsUsed: 0,
        maxAttempts: pkg.question.content.maxAttempts,
        isSolved: false,
        isGameOver: false,
        startedAt: Date.now(),
        durationMs: 0,
        score: calculateGuessThePlayerScore({
          difficulty,
          attemptsUsed: 0,
          maxAttempts: pkg.question.content.maxAttempts,
          isSolved: false,
        }),
        cluesRevealedCount: pkg.question.content.initialUnlockedClues.filter((c) => c.isUnlocked).length,
      },
      hintsUsed: 0,
    };

    const clientDto: GuessThePlayerClientDto = {
      questionId: pkg.question.id,
      sessionId,
      sessionToken,
      seed,
      difficulty,
      mode,
      maxAttempts: session.maxAttempts,
      currentAttempt: 0,
      totalClues: session.allClues.length,
      unlockedClues: session.unlockedClues,
      careerPath: session.careerPath,
      attempts: [],
      isCompleted: false,
      isVictory: false,
    };

    return { session, clientDto };
  }

  /**
   * Submits a guess for an active game session.
   */
  async submitGuess(
    session: GuessThePlayerSession,
    guessedPlayerId: string
  ): Promise<SubmitGuessServiceResult> {
    if (session.status === "COMPLETED") {
      const clientDto = this.toClientDto(session);
      return {
        session,
        clientDto,
        isSuccess: false,
        message: "Game is already completed.",
        isGameOver: true,
        isVictory: session.stats.isSolved,
      };
    }

    // 1. Validate guess with authoritative validator
    const validation = await this.validator.validate({
      questionId: session.sessionId,
      timestamp: Date.now(),
      payload: {
        guessedPlayerId,
        targetPlayer: session.targetPlayer,
      },
    });

    if (!validation.isValid || !validation.proximityFeedback) {
      const clientDto = this.toClientDto(session);
      return {
        session,
        clientDto,
        isSuccess: false,
        message: validation.message || "Invalid guess.",
        isGameOver: false,
        isVictory: false,
      };
    }

    const proximity = validation.proximityFeedback;
    const isCorrect = proximity.isCorrect;
    const newAttemptCount = session.attempts.length + 1;
    const isOutOfAttempts = newAttemptCount >= session.maxAttempts;
    const isGameOver = isCorrect || isOutOfAttempts;
    const durationMs = Date.now() - session.startedAt;

    // 2. Record new Attempt
    const attemptRecord: GuessAttempt = {
      attemptNumber: newAttemptCount,
      timestamp: Date.now(),
      player: {
        id: proximity.guessedPlayer.id,
        displayName: proximity.guessedPlayer.displayName,
        fullName: proximity.guessedPlayer.fullName,
        avatarUrl: proximity.guessedPlayer.avatarUrl,
        nationality: proximity.guessedPlayer.nationality,
        positionCategory: proximity.guessedPlayer.positionCategory,
      },
      feedback: proximity,
      isCorrect,
    };

    const newAttempts = [...session.attempts, attemptRecord];

    // 3. Derive next progression state (clues & career timeline)
    const { unlockedClues, careerPath } = deriveProgressionState(
      session.allClues,
      session.targetPlayer.careerTimeline,
      newAttemptCount,
      session.difficulty
    );

    // 4. Calculate Score
    const score = calculateGuessThePlayerScore({
      difficulty: session.difficulty,
      attemptsUsed: newAttemptCount,
      maxAttempts: session.maxAttempts,
      isSolved: isCorrect,
      durationMs,
      hintsUsed: session.hintsUsed,
    });

    // 5. Update Session
    const updatedSession: GuessThePlayerSession = {
      ...session,
      status: isGameOver ? "COMPLETED" : "RUNNING",
      completedAt: isGameOver ? Date.now() : undefined,
      unlockedClues: isGameOver
        ? session.allClues.map((c) => ({ ...c, isUnlocked: true }))
        : unlockedClues,
      careerPath: isGameOver
        ? session.targetPlayer.careerTimeline.map((c) => ({ ...c, isHidden: false }))
        : careerPath,
      attempts: newAttempts,
      stats: {
        attemptsUsed: newAttemptCount,
        maxAttempts: session.maxAttempts,
        isSolved: isCorrect,
        isGameOver,
        startedAt: session.startedAt,
        completedAt: isGameOver ? Date.now() : undefined,
        durationMs,
        score,
        cluesRevealedCount: unlockedClues.filter((c) => c.isUnlocked).length,
      },
    };

    const clientDto = this.toClientDto(updatedSession);

    return {
      session: updatedSession,
      clientDto,
      isSuccess: true,
      message: isCorrect ? "Brilliant! You found the player!" : "Incorrect guess.",
      isGameOver,
      isVictory: isCorrect,
    };
  }

  /**
   * Surrenders / gives up current game session.
   */
  async giveUp(session: GuessThePlayerSession): Promise<SubmitGuessServiceResult> {
    const durationMs = Date.now() - session.startedAt;
    const score = calculateGuessThePlayerScore({
      difficulty: session.difficulty,
      attemptsUsed: session.attempts.length,
      maxAttempts: session.maxAttempts,
      isSolved: false,
      durationMs,
    });

    const updatedSession: GuessThePlayerSession = {
      ...session,
      status: "COMPLETED",
      completedAt: Date.now(),
      unlockedClues: session.allClues.map((c) => ({ ...c, isUnlocked: true })),
      careerPath: session.targetPlayer.careerTimeline.map((c) => ({ ...c, isHidden: false })),
      stats: {
        attemptsUsed: session.attempts.length,
        maxAttempts: session.maxAttempts,
        isSolved: false,
        isGameOver: true,
        startedAt: session.startedAt,
        completedAt: Date.now(),
        durationMs,
        score,
        cluesRevealedCount: session.allClues.length,
      },
    };

    const clientDto = this.toClientDto(updatedSession);

    return {
      session: updatedSession,
      clientDto,
      isSuccess: true,
      message: "Game surrendered.",
      isGameOver: true,
      isVictory: false,
    };
  }

  /**
   * Transforms internal session to client-safe DTO.
   */
  private toClientDto(session: GuessThePlayerSession): GuessThePlayerClientDto {
    const isGameOver = session.status === "COMPLETED";
    const isVictory = session.stats.isSolved;

    return {
      questionId: `gtp_q_${session.sessionId}`,
      sessionId: session.sessionId,
      sessionToken: Buffer.from(
        JSON.stringify({
          sessionId: session.sessionId,
          targetPlayerId: session.targetPlayer.id,
          seed: session.seed,
          difficulty: session.difficulty,
          mode: session.mode,
          startedAt: session.startedAt,
        })
      ).toString("base64"),
      seed: session.seed,
      difficulty: session.difficulty,
      mode: session.mode,
      maxAttempts: session.maxAttempts,
      currentAttempt: session.attempts.length,
      totalClues: session.allClues.length,
      unlockedClues: session.unlockedClues,
      careerPath: session.careerPath,
      attempts: session.attempts,
      isCompleted: isGameOver,
      isVictory,
      // Target player and stats are ONLY exposed when game is completed!
      targetPlayer: isGameOver ? session.targetPlayer : undefined,
      stats: isGameOver ? session.stats : undefined,
    };
  }
}
