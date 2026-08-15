/**
 * Application Service for Football Tic-Tac-Toe
 * Coordinates domain rules, session state transitions, and move validation.
 * Decoupled from React and Next.js presentation.
 */

import type {
  BoardConfig,
  GridCell,
  Player,
  TicTacToeSession,
  MoveAttempt,
} from "../domain/types";
import {
  checkPlayerEligibleForCell,
  evaluateBoardState,
  calculateGameStats,
} from "../domain/rules";
import { DEFAULT_BOARD_PRESETS } from "../infrastructure/dataset";

/**
 * Creates an empty 3x3 grid matching the given board configuration.
 */
export function createEmptyGrid(config: BoardConfig): GridCell[][] {
  const grid: GridCell[][] = [];

  for (let r = 0; r < 3; r++) {
    const rowCells: GridCell[] = [];
    for (let c = 0; c < 3; c++) {
      rowCells.push({
        row: r,
        col: c,
        rowCriterion: config.rowCriteria[r],
        colCriterion: config.colCriteria[c],
        occupiedBy: null,
        status: "EMPTY",
      });
    }
    grid.push(rowCells);
  }

  return grid;
}

/**
 * Initializes a new deterministic game session.
 */
export function createInitialSession(configIndex: number = 0): TicTacToeSession {
  const selectedConfig = DEFAULT_BOARD_PRESETS[configIndex % DEFAULT_BOARD_PRESETS.length];
  const grid = createEmptyGrid(selectedConfig);

  return {
    sessionId: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    gameId: "football-tic-tac-toe",
    status: "RUNNING",
    startedAt: Date.now(),
    boardConfig: selectedConfig,
    grid,
    moveHistory: [],
    stats: {
      totalAttempts: 0,
      correctMoves: 0,
      incorrectMoves: 0,
      score: 0,
      completedLines: 0,
      accuracy: null,
    },
  };
}

export interface MoveResult {
  session: TicTacToeSession;
  isSuccess: boolean;
  message: string;
  isGameOver: boolean;
}

/**
 * Submits a player choice for a targeted grid cell.
 * Validates against domain rules and updates state immutably.
 */
export function submitPlayerMove(
  session: TicTacToeSession,
  row: number,
  col: number,
  player: Player
): MoveResult {
  // Boundary check
  if (row < 0 || row > 2 || col < 0 || col > 2) {
    return {
      session,
      isSuccess: false,
      message: "Invalid cell coordinates.",
      isGameOver: session.status === "COMPLETED",
    };
  }

  const targetCell = session.grid[row][col];

  // Already occupied check
  if (targetCell.occupiedBy !== null) {
    return {
      session,
      isSuccess: false,
      message: `Cell is already occupied by ${targetCell.occupiedBy.displayName}.`,
      isGameOver: session.status === "COMPLETED",
    };
  }

  // Duplicate player check: A player cannot be placed on more than one cell per session
  const alreadyUsed = session.grid.some((r) =>
    r.some((cell) => cell.occupiedBy?.id === player.id)
  );

  if (alreadyUsed) {
    const invalidAttempt: MoveAttempt = {
      timestamp: Date.now(),
      row,
      col,
      player,
      isValid: false,
      rejectionReason: `${player.displayName} is already placed on the board. You cannot use the same player twice.`,
    };

    const newIncorrect = session.stats.incorrectMoves + 1;
    const newStats = calculateGameStats(
      session.stats.correctMoves,
      newIncorrect,
      session.stats.completedLines
    );

    const updatedSession: TicTacToeSession = {
      ...session,
      moveHistory: [...session.moveHistory, invalidAttempt],
      stats: newStats,
    };

    return {
      session: updatedSession,
      isSuccess: false,
      message: invalidAttempt.rejectionReason!,
      isGameOver: false,
    };
  }

  // Validate player eligibility for cell criteria
  const eligibility = checkPlayerEligibleForCell(player, targetCell);

  if (!eligibility.isEligible) {
    const invalidAttempt: MoveAttempt = {
      timestamp: Date.now(),
      row,
      col,
      player,
      isValid: false,
      rejectionReason: eligibility.reason || "Player does not satisfy both cell criteria.",
    };

    const newIncorrect = session.stats.incorrectMoves + 1;
    const newStats = calculateGameStats(
      session.stats.correctMoves,
      newIncorrect,
      session.stats.completedLines
    );

    const updatedSession: TicTacToeSession = {
      ...session,
      moveHistory: [...session.moveHistory, invalidAttempt],
      stats: newStats,
    };

    return {
      session: updatedSession,
      isSuccess: false,
      message: invalidAttempt.rejectionReason!,
      isGameOver: false,
    };
  }

  // Successful move! Create updated immutable grid
  const newGrid: GridCell[][] = session.grid.map((r, rIdx) =>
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
  const newStats = calculateGameStats(newCorrect, session.stats.incorrectMoves, evaluation.completedLines);

  const isGameOver = evaluation.isFullyClaimed;

  const validAttempt: MoveAttempt = {
    timestamp: Date.now(),
    row,
    col,
    player,
    isValid: true,
  };

  const updatedSession: TicTacToeSession = {
    ...session,
    grid: newGrid,
    status: isGameOver ? "COMPLETED" : "RUNNING",
    completedAt: isGameOver ? Date.now() : undefined,
    moveHistory: [...session.moveHistory, validAttempt],
    stats: newStats,
  };

  return {
    session: updatedSession,
    isSuccess: true,
    message: `Great knowledge! ${player.displayName} fits perfectly!`,
    isGameOver,
  };
}

/**
 * Restarts or cycles to a new board preset session.
 */
export function restartSession(configIndex: number = 0): TicTacToeSession {
  return createInitialSession(configIndex);
}
