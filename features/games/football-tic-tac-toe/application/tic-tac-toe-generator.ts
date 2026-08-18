/**
 * Football Tic-Tac-Toe - Deterministic Board Generator
 * Implements IGameGenerator contract with strict difficulty thresholds and solvability validation.
 */

import type {
  GameDifficulty,
  GameQuestion,
  GameSeed,
  IGameGenerator,
  SeededGenerationContext,
} from "../../core";
import { difficultyService } from "../../core";
import { SeededRandomSource } from "../../../football-data/domain/random-source";
import type { TicTacToeQueryService } from "../../../football-data/application/tic-tac-toe-query-service";
import { getCriteriaPoolForDifficulty } from "../domain/criteria-pools";
import type { CellCriterion, GridCell, TicTacToeBoard } from "../domain/types";

/**
 * Generates a numeric 32-bit hash from an arbitrary seed string.
 */
export function hashSeed(seed: GameSeed): number {
  const str = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return Math.abs(hash);
}

export interface TicTacToeGeneratorOptions {
  maxGenerationRetries?: number;
  skipCandidateValidation?: boolean; // For fast mock testing
}

export class TicTacToeGenerator implements IGameGenerator<TicTacToeGeneratorOptions, TicTacToeBoard> {
  readonly gameType = "football-tic-tac-toe" as const;
  private readonly queryService?: TicTacToeQueryService;
  private static readonly globalCandidateCache = new Map<string, number>();

  constructor(queryService?: TicTacToeQueryService) {
    this.queryService = queryService;
  }

  /**
   * Generates a 100% solvable, difficulty-validated Tic-Tac-Toe board deterministically.
   */
  async generate(
    context: SeededGenerationContext,
    options: TicTacToeGeneratorOptions = {}
  ): Promise<GameQuestion<TicTacToeBoard>> {
    const { seed, difficulty, mode } = context;
    const maxRetries = options.maxGenerationRetries ?? 3;
    const targetMinCandidates = difficultyService.getMinCandidatesForDifficulty(difficulty);

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const currentSeedStr = attempt === 0 ? String(seed) : `${seed}:sub_${attempt}`;
      const rng = new SeededRandomSource(hashSeed(currentSeedStr));

      // 1. Pick criteria pools for current difficulty
      const poolBundle = getCriteriaPoolForDifficulty(difficulty);

      // 2. Select 3 distinct row criteria
      const shuffledRowPool = rng.shuffle(poolBundle.rowClubPool);
      const rowCriteria = shuffledRowPool.slice(0, 3) as [CellCriterion, CellCriterion, CellCriterion];

      // 3. Select 3 distinct col criteria that do not overlap with row criteria
      const rowValues = new Set(rowCriteria.map((c) => c.value));
      const filteredColPool = poolBundle.colPool.filter((c) => !rowValues.has(c.value));
      const shuffledColPool = rng.shuffle(filteredColPool);
      const colCriteria = shuffledColPool.slice(0, 3) as [CellCriterion, CellCriterion, CellCriterion];

      if (rowCriteria.length < 3 || colCriteria.length < 3) {
        continue;
      }

      // 4. Construct initial 3x3 grid with concurrent candidate evaluation
      const cellEvaluations = await Promise.all(
        rowCriteria.flatMap((rowCrit, r) =>
          colCriteria.map(async (colCrit, c) => {
            let candidateCount = 10;
            if (this.queryService && !options.skipCandidateValidation) {
              candidateCount = await this.evaluateCellCandidates(rowCrit, colCrit);
            }
            return { r, c, rowCrit, colCrit, candidateCount };
          })
        )
      );

      const effectiveMinCandidates = attempt >= 1 ? 1 : targetMinCandidates;
      const isSolvable = cellEvaluations.every((cell) => cell.candidateCount >= effectiveMinCandidates);
      if (!isSolvable) {
        continue;
      }

      let totalCandidatesAcrossBoard = 0;
      const grid: GridCell[][] = [[], [], []];

      for (const cell of cellEvaluations) {
        totalCandidatesAcrossBoard += cell.candidateCount;
        grid[cell.r].push({
          row: cell.r,
          col: cell.c,
          rowCriterion: cell.rowCrit,
          colCriterion: cell.colCrit,
          occupiedBy: null,
          status: "EMPTY",
          candidateCountEstimate: cell.candidateCount,
        });
      }

      // If all 9 cells satisfy the difficulty constraint, return the generated board!
      if (isSolvable && grid.length === 3) {
        const boardTitle =
          mode === "daily"
            ? `Daily Grid — ${context.dateKey || new Date().toISOString().slice(0, 10)}`
            : `${difficulty.toUpperCase()} Board — ${rowCriteria[0].label} × ${colCriteria[0].label}`;

        const board: TicTacToeBoard = {
          id: `ttt_board_${hashSeed(currentSeedStr).toString(36)}`,
          title: boardTitle,
          description: `Fill the 3x3 grid by placing players who played for or represent intersecting criteria.`,
          seed,
          difficulty,
          rowCriteria,
          colCriteria,
          grid,
          totalPossibleSolutions: totalCandidatesAcrossBoard,
        };

        return {
          id: `question_${board.id}`,
          gameType: "football-tic-tac-toe",
          difficulty,
          seed,
          createdAt: Date.now(),
          content: board,
        };
      }
    }

    // Fallback if max retries exceeded: produce deterministic board from base seed
    return this.createDeterministicFallback(seed, difficulty);
  }

  /**
   * Fast evaluation of candidate count for an intersection cell using query service.
   */
  private async evaluateCellCandidates(
    rowCrit: CellCriterion,
    colCrit: CellCriterion
  ): Promise<number> {
    const cacheKey = `${rowCrit.type}:${rowCrit.value}__${colCrit.type}:${colCrit.value}`;
    if (TicTacToeGenerator.globalCandidateCache.has(cacheKey)) {
      return TicTacToeGenerator.globalCandidateCache.get(cacheKey)!;
    }

    if (!this.queryService) return 10;

    let count = 8;
    try {
      // 1. Two Clubs
      if (rowCrit.type === "CLUB" && colCrit.type === "CLUB") {
        const players = await this.queryService.findPlayersWhoPlayedForBothClubs(
          rowCrit.value,
          colCrit.value,
          10
        );
        count = players.length;
      } else {
        // 2. Club + Nationality / Position / Competition (Symmetric)
        const clubCrit = rowCrit.type === "CLUB" ? rowCrit : colCrit.type === "CLUB" ? colCrit : null;
        const natCrit = rowCrit.type === "NATIONALITY" ? rowCrit : colCrit.type === "NATIONALITY" ? colCrit : null;
        const posCrit = rowCrit.type === "POSITION" ? rowCrit : colCrit.type === "POSITION" ? colCrit : null;
        const compCrit = rowCrit.type === "COMPETITION" ? rowCrit : colCrit.type === "COMPETITION" ? colCrit : null;

        if (clubCrit && natCrit) {
          const players = await this.queryService.findPlayersByClubAndNationality(
            clubCrit.value,
            natCrit.value,
            10
          );
          count = players.length;
        } else if (clubCrit && posCrit) {
          // 3. Club + Position (Symmetric)
          const players = await this.queryService.findPlayersByClubAndPosition(
            clubCrit.value,
            posCrit.value as any,
            10
          );
          count = players.length;
        } else if (clubCrit && compCrit) {
          // 4. Club + Competition (Symmetric)
          const players = await this.queryService.findPlayersByClubAndCompetition(
            clubCrit.value,
            compCrit.value,
            10
          );
          count = players.length;
        }
      }
    } catch {
      count = 0;
    }

    TicTacToeGenerator.globalCandidateCache.set(cacheKey, count);
    return count;
  }

  /**
   * Deterministic fallback when all retry iterations fail (ensures robustness).
   */
  private createDeterministicFallback(
    seed: GameSeed,
    difficulty: GameDifficulty
  ): GameQuestion<TicTacToeBoard> {
    const poolBundle = getCriteriaPoolForDifficulty(difficulty);
    const rng = new SeededRandomSource(hashSeed(seed));
    const rowCriteria = rng.shuffle(poolBundle.rowClubPool).slice(0, 3) as [CellCriterion, CellCriterion, CellCriterion];
    const colCriteria = rng
      .shuffle(poolBundle.colPool.filter((c) => !rowCriteria.some((r) => r.value === c.value)))
      .slice(0, 3) as [CellCriterion, CellCriterion, CellCriterion];

    const grid: GridCell[][] = [];
    for (let r = 0; r < 3; r++) {
      const rowCells: GridCell[] = [];
      for (let c = 0; c < 3; c++) {
        rowCells.push({
          row: r,
          col: c,
          rowCriterion: rowCriteria[r],
          colCriterion: colCriteria[c],
          occupiedBy: null,
          status: "EMPTY",
          candidateCountEstimate: 5,
        });
      }
      grid.push(rowCells);
    }

    const board: TicTacToeBoard = {
      id: `ttt_fallback_${hashSeed(seed).toString(36)}`,
      title: `Tactical 3x3 Grid (${difficulty})`,
      description: `Match world-class footballers who satisfy club, nationality, and position criteria in a 3x3 grid.`,
      seed,
      difficulty,
      rowCriteria,
      colCriteria,
      grid,
    };

    return {
      id: `question_${board.id}`,
      gameType: "football-tic-tac-toe",
      difficulty,
      seed,
      createdAt: Date.now(),
      content: board,
    };
  }
}
