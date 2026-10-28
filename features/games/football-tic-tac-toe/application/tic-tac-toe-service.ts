/**
 * Application Service for Football Tic-Tac-Toe
 * Coordinates board generation, move submission, hint retrieval, and session lifecycle.
 * Decoupled from React and Next.js presentation.
 */

import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import { calculateTicTacToeStats, evaluateBoardState } from "../domain/rules";
import type {
  CandidatePlayerDto,
  GridCell,
  TicTacToeBoard,
  TicTacToeMove,
  TicTacToeSession,
} from "../domain/types";
import { TicTacToeGenerator } from "./tic-tac-toe-generator";
import { TicTacToeValidator } from "./tic-tac-toe-validator";

export interface SubmitMoveResult {
  session: TicTacToeSession;
  isSuccess: boolean;
  message: string;
  isGameOver: boolean;
}

export class TicTacToeService {
  private readonly generator: TicTacToeGenerator;
  private readonly validator: TicTacToeValidator;

  constructor(generator: TicTacToeGenerator, validator: TicTacToeValidator) {
    this.generator = generator;
    this.validator = validator;
  }

  /**
   * Initializes a new deterministic game session for the specified difficulty and seed.
   */
  async createSession(params: {
    difficulty?: GameDifficulty;
    seed?: GameSeed;
    mode?: GameMode;
    board?: TicTacToeBoard;
    customCriteriaIds?: string[];
  } = {}): Promise<TicTacToeSession> {
    const difficulty = params.difficulty || "medium";
    const seed = params.seed || `seed_${Date.now()}`;
    const mode = params.mode || "single-player";

    let board = params.board;
    if (!board) {
      const question = await this.generator.generate(
        {
          seed,
          difficulty,
          mode,
        },
        {
          customCriteriaIds: params.customCriteriaIds,
        }
      );
      board = question.content;
    }

    const initialStats = calculateTicTacToeStats({
      correctMoves: 0,
      incorrectMoves: 0,
      completedLines: 0,
      claimedCount: 0,
      difficulty,
    });

    return {
      sessionId: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      gameType: "football-tic-tac-toe",
      mode,
      difficulty,
      seed,
      status: "RUNNING",
      startedAt: Date.now(),
      board,
      moveHistory: [],
      stats: initialStats,
      hintsUsed: 0,
    };
  }

  /**
   * Submits a player choice for a targeted grid cell.
   */
  async submitMove(
    session: TicTacToeSession,
    row: number,
    col: number,
    player: CandidatePlayerDto
  ): Promise<SubmitMoveResult> {
    if (session.status === "COMPLETED") {
      return {
        session,
        isSuccess: false,
        message: "Game is already completed.",
        isGameOver: true,
      };
    }

    const validation = await this.validator.validate({
      questionId: session.board.id,
      timestamp: Date.now(),
      payload: {
        row,
        col,
        player,
        currentGrid: session.board.grid,
      },
    });

    if (!validation.isValid) {
      const invalidMove: TicTacToeMove = {
        timestamp: Date.now(),
        row,
        col,
        player,
        isValid: false,
        rejectionReason: validation.message,
      };

      const newIncorrect = session.stats.incorrectMoves + 1;
      const newStats = calculateTicTacToeStats({
        correctMoves: session.stats.correctMoves,
        incorrectMoves: newIncorrect,
        completedLines: session.stats.completedLines,
        claimedCount: session.stats.claimedCount,
        difficulty: session.difficulty,
        hintsUsed: session.hintsUsed,
      });

      return {
        session: {
          ...session,
          moveHistory: [...session.moveHistory, invalidMove],
          stats: newStats,
        },
        isSuccess: false,
        message: validation.message,
        isGameOver: false,
      };
    }

    // Valid move! Create updated immutable grid
    const newGrid: GridCell[][] = session.board.grid.map((r, rIdx) =>
      r.map((cell, cIdx) => {
        if (rIdx === row && cIdx === col) {
          return {
            ...cell,
            occupiedBy: player,
            status: "OCCUPIED" as const,
          };
        }
        return cell;
      })
    );

    const evaluation = evaluateBoardState(newGrid);
    const newCorrect = session.stats.correctMoves + 1;
    const isGameOver = evaluation.isFullyClaimed;

    const newStats = calculateTicTacToeStats({
      correctMoves: newCorrect,
      incorrectMoves: session.stats.incorrectMoves,
      completedLines: evaluation.completedLines,
      claimedCount: evaluation.claimedCount,
      difficulty: session.difficulty,
      hintsUsed: session.hintsUsed,
      durationMs: Date.now() - session.startedAt,
    });

    const validMove: TicTacToeMove = {
      timestamp: Date.now(),
      row,
      col,
      player,
      isValid: true,
    };

    const updatedSession: TicTacToeSession = {
      ...session,
      board: {
        ...session.board,
        grid: newGrid,
      },
      status: isGameOver ? "COMPLETED" : "RUNNING",
      completedAt: isGameOver ? Date.now() : undefined,
      moveHistory: [...session.moveHistory, validMove],
      stats: newStats,
    };

    return {
      session: updatedSession,
      isSuccess: true,
      message: validation.message,
      isGameOver,
    };
  }
}
