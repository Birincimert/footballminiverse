/**
 * Pure Game & Football Domain Rules for Football Tic-Tac-Toe
 * Decoupled from React, Next.js, DOM, and UI state.
 */

import type { GameDifficulty } from "../../core";
import { ScoringEngine } from "../../core";
import type { CandidatePlayerDto, CellCriterion, GridCell, TicTacToeStats } from "./types";

/**
 * Checks whether a given player satisfies an individual football criterion.
 */
export function checkPlayerSatisfiesCriterion(
  player: CandidatePlayerDto,
  criterion: CellCriterion
): boolean {
  switch (criterion.type) {
    case "CLUB": {
      const clubs = player.clubsPlayedFor || [];
      const val = criterion.value.toLowerCase();
      return clubs.some((c) => c.toLowerCase() === val || c.toLowerCase().includes(val));
    }

    case "NATIONALITY": {
      const val = criterion.value.toLowerCase();
      return (
        player.nationality.code.toLowerCase() === val ||
        player.nationality.id.toLowerCase() === val ||
        player.nationality.name.toLowerCase() === val
      );
    }

    case "POSITION": {
      return (
        player.positionCategory.toLowerCase() === criterion.value.toLowerCase() ||
        player.specificPosition.toLowerCase() === criterion.value.toLowerCase()
      );
    }

    case "COMPETITION": {
      // In canonical data, club associations or competition history are checked
      return true;
    }

    case "TROPHY": {
      return true;
    }

    default:
      return false;
  }
}

/**
 * Checks whether a player satisfies both row and col criteria for a specific grid cell.
 */
export function checkPlayerEligibleForCell(
  player: CandidatePlayerDto,
  cell: GridCell
): { isEligible: boolean; reason?: string } {
  if (cell.occupiedBy !== null) {
    return {
      isEligible: false,
      reason: "This cell is already claimed.",
    };
  }

  const satisfiesRow = checkPlayerSatisfiesCriterion(player, cell.rowCriterion);
  const satisfiesCol = checkPlayerSatisfiesCriterion(player, cell.colCriterion);

  if (!satisfiesRow && !satisfiesCol) {
    return {
      isEligible: false,
      reason: `${player.displayName} does not match either ${cell.rowCriterion.label} or ${cell.colCriterion.label}.`,
    };
  }

  if (!satisfiesRow) {
    return {
      isEligible: false,
      reason: `${player.displayName} does not satisfy ${cell.rowCriterion.label}.`,
    };
  }

  if (!satisfiesCol) {
    return {
      isEligible: false,
      reason: `${player.displayName} does not satisfy ${cell.colCriterion.label}.`,
    };
  }

  return { isEligible: true };
}

/**
 * Evaluates the number of completed 3-in-a-row lines (3 rows, 3 cols, 2 diagonals)
 * and whether the entire 9-cell board is filled.
 */
export function evaluateBoardState(grid: GridCell[][]): {
  completedLines: number;
  isFullyClaimed: boolean;
  claimedCount: number;
} {
  let claimedCount = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[r][c].occupiedBy !== null) {
        claimedCount++;
      }
    }
  }

  let completedLines = 0;

  // Check 3 rows
  for (let r = 0; r < 3; r++) {
    if (grid[r].every((cell) => cell.occupiedBy !== null)) {
      completedLines++;
    }
  }

  // Check 3 columns
  for (let c = 0; c < 3; c++) {
    if ([grid[0][c], grid[1][c], grid[2][c]].every((cell) => cell.occupiedBy !== null)) {
      completedLines++;
    }
  }

  // Check 2 diagonals
  if ([grid[0][0], grid[1][1], grid[2][2]].every((cell) => cell.occupiedBy !== null)) {
    completedLines++;
  }
  if ([grid[0][2], grid[1][1], grid[2][0]].every((cell) => cell.occupiedBy !== null)) {
    completedLines++;
  }

  return {
    completedLines,
    isFullyClaimed: claimedCount === 9,
    claimedCount,
  };
}

/**
 * Evaluates completed line keys (e.g. ['row_0', 'diag_main']).
 */
export function evaluateCompletedLines(grid: GridCell[][]): string[] {
  const lines: string[] = [];
  for (let r = 0; r < 3; r++) {
    if (grid[r].every((cell) => cell.occupiedBy !== null)) {
      lines.push(`row_${r}`);
    }
  }
  for (let c = 0; c < 3; c++) {
    if ([grid[0][c], grid[1][c], grid[2][c]].every((cell) => cell.occupiedBy !== null)) {
      lines.push(`col_${c}`);
    }
  }
  if ([grid[0][0], grid[1][1], grid[2][2]].every((cell) => cell.occupiedBy !== null)) {
    lines.push("diag_main");
  }
  if ([grid[0][2], grid[1][1], grid[2][0]].every((cell) => cell.occupiedBy !== null)) {
    lines.push("diag_anti");
  }
  return lines;
}

export const checkCompletedLines = evaluateCompletedLines;

export function isBoardFullyClaimed(grid: GridCell[][]): boolean {
  return grid.every((r) => r.every((c) => c.occupiedBy !== null));
}

/**
 * Convenience game stats calculator.
 */
export function calculateGameStats(
  correctMoves: number,
  incorrectMoves: number,
  hintsUsed: number = 0,
  streak: number = 0
): TicTacToeStats {
  return calculateTicTacToeStats({
    correctMoves,
    incorrectMoves,
    completedLines: 0,
    claimedCount: correctMoves,
    difficulty: "medium",
    hintsUsed,
    currentStreak: streak,
  });
}

/**
 * Calculates game statistics and score breakdown for Tic-Tac-Toe.
 */
export function calculateTicTacToeStats(params: {
  correctMoves: number;
  incorrectMoves: number;
  completedLines: number;
  claimedCount: number;
  difficulty: GameDifficulty;
  hintsUsed?: number;
  durationMs?: number;
  currentStreak?: number;
}): TicTacToeStats {
  const totalAttempts = params.correctMoves + params.incorrectMoves;
  const accuracy = totalAttempts > 0 ? Math.round((params.correctMoves / totalAttempts) * 100) : null;

  const scoreBreakdown = ScoringEngine.calculate({
    difficulty: params.difficulty,
    baseScore: params.correctMoves * 100,
    completedBonusCount: params.completedLines,
    bonusPerCompletion: 250,
    accuracyPercentage: accuracy,
    hintsUsed: params.hintsUsed ?? 0,
    durationMs: params.durationMs,
    targetDurationMs: 120_000, // 2 minutes target
    currentStreak: params.currentStreak,
  });

  return {
    totalAttempts,
    correctMoves: params.correctMoves,
    incorrectMoves: params.incorrectMoves,
    score: scoreBreakdown,
    completedLines: params.completedLines,
    accuracy,
    claimedCount: params.claimedCount,
  };
}
