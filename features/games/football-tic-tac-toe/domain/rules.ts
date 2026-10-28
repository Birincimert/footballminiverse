/**
 * Pure Game & Football Domain Rules for Football Tic-Tac-Toe
 * Decoupled from React, Next.js, DOM, and UI state.
 */

import type { GameDifficulty } from "../../core";
import { ScoringEngine } from "../../core";
import type {
  CandidatePlayerDto,
  CellCriterion,
  GridCell,
  LocalMultiplayerEvaluationResult,
  MultiplayerCustomUnit,
  MultiplayerDurationPreset,
  MultiplayerTeamId,
  TicTacToeMove,
  TicTacToeStats,
} from "./types";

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
    elapsedMs: params.durationMs ?? 0,
  };
}

/**
 * Formats an elapsed duration in milliseconds as MM:SS, or HH:MM:SS if >= 1 hour.
 * Safely handles negative, NaN, or infinite values.
 */
export function formatElapsedDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) {
    return "00:00";
  }
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Builds the 3x3 emoji grid for the result share card based on actual cell outcomes.
 * - 🟩 if the cell is solved and had 0 wrong attempts on that cell
 * - 🟥 if the cell is unsolved OR had at least 1 wrong attempt on that cell
 */
export function buildShareEmojiGrid(
  grid: GridCell[][],
  moveHistory: TicTacToeMove[] = []
): string {
  return grid
    .map((row, rIdx) =>
      row
        .map((cell, cIdx) => {
          if (!cell.occupiedBy) {
            return "🟥";
          }
          const hadMissOnCell = moveHistory.some(
            (m) => m.row === rIdx && m.col === cIdx && !m.isValid
          );
          return hadMissOnCell ? "🟥" : "🟩";
        })
        .join("")
    )
    .join("\n");
}

/**
 * Sanitizes and bounds a team name for Local Multiplayer mode.
 */
export function sanitizeTeamName(
  rawName: string | null | undefined,
  fallbackName: string,
  maxLength: number = 24
): string {
  if (!rawName || typeof rawName !== "string") {
    return fallbackName;
  }
  const cleaned = rawName
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : fallbackName;
}

/**
 * Resolves and clamps the turn duration in seconds for Local Multiplayer mode.
 * Preset options: 15s, 30s, 60s, or custom (clamped between 5s and 600s).
 */
export function resolveTurnDurationSeconds(
  preset: MultiplayerDurationPreset,
  customValue: number = 30,
  customUnit: MultiplayerCustomUnit = "seconds"
): number {
  if (preset === 15 || preset === 30 || preset === 60) {
    return preset;
  }
  if (!Number.isFinite(customValue) || customValue <= 0) {
    return 30;
  }
  const rawSeconds =
    customUnit === "minutes" ? Math.round(customValue * 60) : Math.round(customValue);
  return Math.min(Math.max(rawSeconds, 5), 600);
}

/**
 * Evaluates a Local Multiplayer 3x3 board for 3-in-a-row line completion or full-grid draw.
 * Classic Tic-Tac-Toe win rule:
 * - First team to complete a 3-in-a-row line (row, column, or diagonal) of their own claimed cells wins the round (+1 point).
 * - If all 9 cells are claimed and neither team has a 3-in-a-row line, the round ends in a DRAW (0 points awarded).
 */
export function evaluateLocalMultiplayerBoard(
  grid: GridCell[][],
  cellOwners: (MultiplayerTeamId | null)[][]
): LocalMultiplayerEvaluationResult {
  const lines: Array<[number, number][]> = [
    // Rows
    [[0, 0], [0, 1], [0, 2]],
    [[1, 0], [1, 1], [1, 2]],
    [[2, 0], [2, 1], [2, 2]],
    // Columns
    [[0, 0], [1, 0], [2, 0]],
    [[0, 1], [1, 1], [2, 1]],
    [[0, 2], [1, 2], [2, 2]],
    // Diagonals
    [[0, 0], [1, 1], [2, 2]],
    [[0, 2], [1, 1], [2, 0]],
  ];

  let blueCellsCount = 0;
  let redCellsCount = 0;
  let totalOccupied = 0;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const owner = cellOwners[r]?.[c] ?? grid[r]?.[c]?.ownerTeam ?? null;
      if (owner === "BLUE") blueCellsCount++;
      if (owner === "RED") redCellsCount++;
      if (grid[r]?.[c]?.occupiedBy !== null || owner !== null) {
        totalOccupied++;
      }
    }
  }

  for (const line of lines) {
    const owners = line.map(([r, c]) => cellOwners[r]?.[c] ?? grid[r]?.[c]?.ownerTeam ?? null);
    if (owners[0] && owners[0] === owners[1] && owners[1] === owners[2]) {
      const winnerTeam = owners[0];
      return {
        isRoundOver: true,
        outcome: winnerTeam === "BLUE" ? "BLUE_WIN" : "RED_WIN",
        winnerTeam,
        winningCells: line.map(([r, c]) => `${r}-${c}`),
        blueCellsCount,
        redCellsCount,
      };
    }
  }

  if (totalOccupied >= 9) {
    return {
      isRoundOver: true,
      outcome: "DRAW",
      winnerTeam: null,
      winningCells: [],
      blueCellsCount,
      redCellsCount,
    };
  }

  return {
    isRoundOver: false,
    outcome: null,
    winnerTeam: null,
    winningCells: [],
    blueCellsCount,
    redCellsCount,
  };
}
