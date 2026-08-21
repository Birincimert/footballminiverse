/**
 * Football Tic-Tac-Toe - Answer & Move Validator
 * Implements IAnswerValidator with authoritative domain rule and query verification.
 * Emits semantic error codes and parameters for localization.
 */

import type { GameAnswer, IAnswerValidator, ValidationFeedback } from "../../core";
import type { TicTacToeQueryService } from "../../../football-data/application/tic-tac-toe-query-service";
import {
  calculateGameStats,
  calculateTicTacToeStats,
  evaluateCompletedLines,
  checkPlayerEligibleForCell,
  isBoardFullyClaimed,
} from "../domain/rules";
import type {
  CandidatePlayerDto,
  CellCriterion,
  GridCell,
  TicTacToeStats,
  TicTacToeValidationCode,
} from "../domain/types";

export interface TicTacToeMovePayload {
  row: number;
  col: number;
  player: CandidatePlayerDto;
  currentGrid: GridCell[][];
  currentStats?: TicTacToeStats;
}

export interface TicTacToeValidationResult extends ValidationFeedback {
  isValid: boolean;
  code?: TicTacToeValidationCode;
  params?: Record<string, string | number>;
  message: string;
  reason?: string;
  isDuplicate?: boolean;
  updatedGrid?: GridCell[][];
  updatedStats?: TicTacToeStats;
  completedLines?: string[];
  isGameOver?: boolean;
}

export class TicTacToeValidator
  implements IAnswerValidator<TicTacToeMovePayload, TicTacToeValidationResult>
{
  readonly gameType = "football-tic-tac-toe" as const;
  private readonly queryService?: TicTacToeQueryService;

  constructor(queryService?: TicTacToeQueryService) {
    this.queryService = queryService;
  }

  /**
   * Authoritatively validates a player move attempt and calculates updated state.
   */
  async validate(answer: GameAnswer<TicTacToeMovePayload>): Promise<TicTacToeValidationResult> {
    const { row, col, player, currentGrid, currentStats } = answer.payload;

    // 1. Boundary check
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return {
        isValid: false,
        code: "INVALID_COORDINATES",
        message: "Invalid cell coordinates.",
        reason: "Coordinates outside 3x3 grid boundary.",
      };
    }

    const targetCell = currentGrid[row]?.[col];
    if (!targetCell) {
      return {
        isValid: false,
        code: "CELL_NOT_FOUND",
        message: "Cell not found on board.",
      };
    }

    // 2. Already occupied check
    if (targetCell.occupiedBy !== null) {
      return {
        isValid: false,
        code: "CELL_ALREADY_OCCUPIED",
        params: { player: targetCell.occupiedBy.displayName },
        message: `Cell is already claimed by ${targetCell.occupiedBy.displayName}.`,
        reason: "Cell already occupied.",
      };
    }

    // 3. Duplicate player check across the entire board
    const alreadyPlaced = currentGrid.some((r) =>
      r.some((cell) => cell.occupiedBy?.id === player.id)
    );

    if (alreadyPlaced) {
      return {
        isValid: false,
        isDuplicate: true,
        code: "DUPLICATE_PLAYER",
        params: { player: player.displayName },
        message: `${player.displayName} is already placed on the board. You cannot use the same player twice.`,
        reason: "Duplicate player placement.",
      };
    }

    // 4. Validate player against row and column criteria
    if (this.queryService && player.id) {
      const criteriaInput = this.mapCriteriaToQueryCriteria(
        targetCell.rowCriterion,
        targetCell.colCriterion
      );
      const queryValidation = await this.queryService.validatePlayerForCell(
        player.id,
        criteriaInput
      );

      if (!queryValidation.isValid) {
        const streak = currentStats?.score?.streakBonus ? 1 : 0;
        const stats = currentStats
          ? calculateGameStats(
              currentStats.correctMoves,
              currentStats.incorrectMoves + 1,
              0,
              streak
            )
          : undefined;

        return {
          isValid: false,
          code: (queryValidation.code as TicTacToeValidationCode) || "PLAYER_NOT_AT_CLUB",
          params: queryValidation.params || { player: player.displayName },
          message: queryValidation.reason || `${player.displayName} does not satisfy cell criteria.`,
          reason: queryValidation.reason,
          updatedStats: stats,
        };
      }
    } else {
      // Fallback to pure domain rule validation
      const ruleCheck = checkPlayerEligibleForCell(player, targetCell);
      if (!ruleCheck.isEligible) {
        const streak = currentStats?.score?.streakBonus ? 1 : 0;
        const stats = currentStats
          ? calculateGameStats(
              currentStats.correctMoves,
              currentStats.incorrectMoves + 1,
              0,
              streak
            )
          : undefined;

        return {
          isValid: false,
          code: "PLAYER_NOT_AT_CLUB",
          params: { player: player.displayName },
          message: ruleCheck.reason || `${player.displayName} does not satisfy cell criteria.`,
          reason: ruleCheck.reason,
          updatedStats: stats,
        };
      }
    }

    // 5. Successful Move: Compute updated board, lines, and stats
    const updatedGrid: GridCell[][] = currentGrid.map((r, rIdx) =>
      r.map((c, cIdx) => {
        if (rIdx === row && cIdx === col) {
          return {
            ...c,
            occupiedBy: player,
            claimedAt: Date.now(),
          };
        }
        return { ...c };
      })
    );

    const completedLines = evaluateCompletedLines(updatedGrid);
    const fullyClaimed = isBoardFullyClaimed(updatedGrid);
    const isGameOver = fullyClaimed;

    const baseCorrect = (currentStats?.correctMoves ?? 0) + 1;
    const baseIncorrect = currentStats?.incorrectMoves ?? 0;

    const updatedStats = calculateTicTacToeStats({
      correctMoves: baseCorrect,
      incorrectMoves: baseIncorrect,
      completedLines: completedLines.length,
      claimedCount: baseCorrect,
      difficulty: "medium",
      hintsUsed: 0,
      currentStreak: baseCorrect,
    });

    return {
      isValid: true,
      code: "MOVE_VALID",
      params: { player: player.displayName },
      message: `Brilliant! ${player.displayName} fits perfectly!`,
      scoreEarned: 100,
      updatedGrid,
      updatedStats,
      completedLines,
      isGameOver,
    };
  }

  private mapCriteriaToQueryCriteria(rowCrit: CellCriterion, colCrit: CellCriterion) {
    const res: Record<string, string | undefined> = {};
    const applyCriterion = (c: CellCriterion) => {
      if (c.type === "CLUB") {
        if (!res.clubIdA) {
          res.clubIdA = c.value;
          res.clubLabelA = c.label;
        } else {
          res.clubIdB = c.value;
          res.clubLabelB = c.label;
        }
      } else if (c.type === "NATIONALITY") {
        res.nationalityId = c.value;
        res.nationalityLabel = c.label;
      } else if (c.type === "COMPETITION") {
        if (!res.competitionId) {
          res.competitionId = c.value;
          res.competitionLabel = c.label;
          res.competitionRequirement = (c.metadata?.honorRequirement as "PLAYED" | "WINNER") || "PLAYED";
        } else {
          res.competitionIdB = c.value;
          res.competitionLabelB = c.label;
          res.competitionRequirementB = (c.metadata?.honorRequirement as "PLAYED" | "WINNER") || "PLAYED";
        }
      }
    };

    applyCriterion(rowCrit);
    applyCriterion(colCrit);
    return res;
  }
}
