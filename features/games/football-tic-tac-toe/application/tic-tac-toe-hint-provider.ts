/**
 * Football Tic-Tac-Toe - Progressive Hint Provider
 * Implements IHintProvider for generating helpful clues without revealing player identity.
 */

import type { Hint, IHintProvider } from "../../core";
import { difficultyService } from "../../core";
import type { TicTacToeQueryService } from "../../../football-data/application/tic-tac-toe-query-service";
import type { GridCell } from "../domain/types";

export interface TicTacToeHintData {
  clue: string;
  hintLevel: number;
  revealedCategory: "NATIONALITY" | "POSITION" | "ERA" | "CLUB";
}

export class TicTacToeHintProvider
  implements IHintProvider<GridCell, TicTacToeHintData>
{
  readonly gameType = "football-tic-tac-toe" as const;
  private readonly queryService?: TicTacToeQueryService;

  constructor(queryService?: TicTacToeQueryService) {
    this.queryService = queryService;
  }

  async generateHint(cell: GridCell, level: number): Promise<Hint<TicTacToeHintData> | null> {
    const penalty = difficultyService.getHintPenalty("medium", level);

    // If query service is available, get real candidates to build tailored hints
    let candidateSummary: any = null;
    if (this.queryService) {
      try {
        if (cell.rowCriterion.type === "CLUB" && cell.colCriterion.type === "CLUB") {
          const players = await this.queryService.findPlayersWhoPlayedForBothClubs(
            cell.rowCriterion.value,
            cell.colCriterion.value,
            5
          );
          if (players.length > 0) candidateSummary = players[0];
        } else if (cell.rowCriterion.type === "CLUB" && cell.colCriterion.type === "NATIONALITY") {
          const players = await this.queryService.findPlayersByClubAndNationality(
            cell.rowCriterion.value,
            cell.colCriterion.value,
            5
          );
          if (players.length > 0) candidateSummary = players[0];
        } else if (cell.rowCriterion.type === "CLUB" && cell.colCriterion.type === "POSITION") {
          const players = await this.queryService.findPlayersByClubAndPosition(
            cell.rowCriterion.value,
            cell.colCriterion.value as any,
            5
          );
          if (players.length > 0) candidateSummary = players[0];
        }
      } catch {
        // Fallback to heuristic clues
      }
    }

    if (level === 1) {
      // Level 1: Nationality hint
      const natClue = candidateSummary?.nationalityCode
        ? `One world-class candidate represents national team code: ${candidateSummary.nationalityCode}.`
        : cell.colCriterion.type === "NATIONALITY"
        ? `Remember: The candidate represents ${cell.colCriterion.label}!`
        : `Look for top international stars who played for both ${cell.rowCriterion.label} and ${cell.colCriterion.label}.`;

      return {
        id: `hint_${cell.row}_${cell.col}_lvl1`,
        level: 1,
        type: "NATIONALITY",
        label: "Nationality Clue",
        scorePenalty: penalty,
        data: {
          hintLevel: 1,
          revealedCategory: "NATIONALITY",
          clue: natClue,
        },
      };
    }

    if (level === 2) {
      // Level 2: Tactical / Position hint
      const posClue = candidateSummary?.positionCategory
        ? `A valid player for this cell plays as a ${candidateSummary.positionCategory}.`
        : cell.colCriterion.type === "POSITION"
        ? `The target player must specifically be a registered ${cell.colCriterion.label}.`
        : `Think about attackers or midfielders who made headline transfers between these sides.`;

      return {
        id: `hint_${cell.row}_${cell.col}_lvl2`,
        level: 2,
        type: "POSITION",
        label: "Position Clue",
        scorePenalty: penalty,
        data: {
          hintLevel: 2,
          revealedCategory: "POSITION",
          clue: posClue,
        },
      };
    }

    // Level 3: Strong clue
    return {
      id: `hint_${cell.row}_${cell.col}_lvl3`,
      level: 3,
      type: "CLUB",
      label: "Era & Transfer Clue",
      scorePenalty: penalty,
      data: {
        hintLevel: 3,
        revealedCategory: "CLUB",
        clue: `A valid player featured prominently in European competitions. Check UEFA Champions League matchday rosters!`,
      },
    };
  }
}
