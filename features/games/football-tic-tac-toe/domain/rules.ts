/**
 * Pure Game & Football Domain Rules for Football Tic-Tac-Toe
 * Decoupled from React, Next.js, DOM, and UI state.
 */

import type { Criterion, GridCell, Player, GameStats } from "./types";

/**
 * Checks whether a given player satisfies an individual football criterion.
 */
export function checkPlayerSatisfiesCriterion(player: Player, criterion: Criterion): boolean {
  switch (criterion.type) {
    case "CLUB":
      return player.clubsPlayedFor.includes(criterion.value);

    case "NATIONALITY":
      return (
        player.nationality.code.toLowerCase() === criterion.value.toLowerCase() ||
        player.nationality.id.toLowerCase() === criterion.value.toLowerCase() ||
        player.nationality.name.toLowerCase() === criterion.value.toLowerCase()
      );

    case "TROPHY":
      return (
        Array.isArray(player.trophiesWon) &&
        player.trophiesWon.some((t) => t.toLowerCase() === criterion.value.toLowerCase())
      );

    default:
      return false;
  }
}

/**
 * Checks whether a player satisfies both the row and column criteria for a specific grid cell.
 */
export function checkPlayerEligibleForCell(
  player: Player,
  cell: GridCell
): { isEligible: boolean; reason?: string } {
  if (cell.occupiedBy !== null) {
    return {
      isEligible: false,
      reason: "This cell is already occupied.",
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
      reason: `${player.displayName} did not play for or achieve ${cell.rowCriterion.label}.`,
    };
  }

  if (!satisfiesCol) {
    return {
      isEligible: false,
      reason: `${player.displayName} does not match ${cell.colCriterion.label}.`,
    };
  }

  return { isEligible: true };
}

/**
 * Evaluates the number of completed 3-in-a-row lines (horizontal, vertical, diagonal)
 * and whether the entire 9-cell board is filled.
 */
export function evaluateBoardState(grid: GridCell[][]): {
  completedLines: number;
  isFullyClaimed: boolean;
  claimedCellCount: number;
} {
  let claimedCellCount = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[r][c].occupiedBy !== null) {
        claimedCellCount++;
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

  // Check diagonals
  if ([grid[0][0], grid[1][1], grid[2][2]].every((cell) => cell.occupiedBy !== null)) {
    completedLines++;
  }
  if ([grid[0][2], grid[1][1], grid[2][0]].every((cell) => cell.occupiedBy !== null)) {
    completedLines++;
  }

  return {
    completedLines,
    isFullyClaimed: claimedCellCount === 9,
    claimedCellCount,
  };
}

/**
 * Calculates deterministic game stats based on correct and incorrect attempts.
 */
export function calculateGameStats(
  correctMoves: number,
  incorrectMoves: number,
  completedLines: number
): GameStats {
  const totalAttempts = correctMoves + incorrectMoves;
  const accuracy = totalAttempts > 0 ? Math.round((correctMoves / totalAttempts) * 100) : null;
  
  // Score formula: 100 points per correct cell + 250 bonus per completed line - 20 per mistake (min 0)
  const rawScore = correctMoves * 100 + completedLines * 250 - incorrectMoves * 20;
  const score = Math.max(0, rawScore);

  return {
    totalAttempts,
    correctMoves,
    incorrectMoves,
    score,
    completedLines,
    accuracy,
  };
}
