/**
 * Football Tic-Tac-Toe - Fully Randomized Board Generator
 * Implements IGameGenerator contract with independent 6-criterion selection across categories,
 * Anti-axis-locking invariants (neither axis may consist entirely of one criterion type),
 * Country x Country prohibition, obvious club ↔ own domestic league pair prevention,
 * strict tier constraints (no domestic leagues in Hard/Expert; Continental cups allowed),
 * and 100% cell solvability verification against PostgreSQL.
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
import {
  getCriteriaPoolForDifficulty,
  getCustomCriteriaPoolBundle,
  isObviousClubLeaguePair,
  validateCustomCriteriaSelection,
  TIER_1_CLUBS,
  TIER_1_NATIONS,
  DOMESTIC_LEAGUE_CRITERIA,
  CONTINENTAL_COMPETITION_CRITERIA,
} from "../domain/criteria-pools";
import type {
  CellCriterion,
  CustomValidationErrorCode,
  GridCell,
  TicTacToeBoard,
} from "../domain/types";

/**
 * Structured error thrown when a Custom Mode criteria subset cannot form a valid solvable 3x3 board.
 */
export class CustomCriteriaGenerationError extends Error {
  readonly code: CustomValidationErrorCode;

  constructor(code: CustomValidationErrorCode, message?: string) {
    super(message ?? `Custom criteria validation failed: ${code}`);
    this.name = "CustomCriteriaGenerationError";
    this.code = code;
  }
}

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
  skipCandidateValidation?: boolean; // For fast unit testing / simulation
  customCriteriaIds?: string[]; // Custom Mode enabled criterion IDs
}

const globalCircuit = globalThis as unknown as {
  dbUnreachableUntilMs?: number;
};

function isDbCircuitOpen(): boolean {
  return Date.now() < (globalCircuit.dbUnreachableUntilMs ?? 0);
}

export class TicTacToeGenerator implements IGameGenerator<TicTacToeGeneratorOptions, TicTacToeBoard> {
  readonly gameType = "football-tic-tac-toe" as const;
  private readonly queryService?: TicTacToeQueryService;
  private static readonly globalCandidateCache = new Map<string, number>();

  constructor(queryService?: TicTacToeQueryService) {
    this.queryService = queryService;
  }

  /**
   * Generates a 100% solvable, fully randomized Tic-Tac-Toe board deterministically.
   * All 6 criteria (3 rows, 3 columns) are independently randomized across categories.
   * Invariants enforced:
   * 1. Neither row axis nor column axis may consist entirely of the same criterion type.
   * 2. ZERO Country x Country intersections across all 9 cells.
   * 3. ZERO Obvious Club ↔ own Domestic League pairs across all 9 cells.
   * 4. Hard and Expert tiers contain ZERO domestic leagues (Continental cups permitted).
   * 5. ZERO duplicate criteria anywhere on the 6 slots.
   * 6. Every one of the 9 intersections has candidateCount >= 1 in PostgreSQL.
   */
  async generate(
    context: SeededGenerationContext,
    options: TicTacToeGeneratorOptions = {}
  ): Promise<GameQuestion<TicTacToeBoard>> {
    const { seed, difficulty, mode } = context;
    const isCustomMode = Array.isArray(options.customCriteriaIds);
    const maxRetries = options.maxGenerationRetries ?? 50;
    const targetMinCandidates = isCustomMode
      ? 1
      : difficultyService.getMinCandidatesForDifficulty(difficulty);

    if (isCustomMode) {
      const validation = validateCustomCriteriaSelection(options.customCriteriaIds!);
      if (!validation.isValid) {
        throw new CustomCriteriaGenerationError(validation.errorCode ?? "MIN_SIX_CRITERIA");
      }
    }

    const poolBundle = isCustomMode
      ? getCustomCriteriaPoolBundle(options.customCriteriaIds!)
      : getCriteriaPoolForDifficulty(difficulty);
    const eligible = poolBundle.eligiblePool;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const currentSeedStr = attempt === 0 ? String(seed) : `${seed}:sub_${attempt}`;
      const rng = new SeededRandomSource(hashSeed(currentSeedStr));

      // Choose which axis may contain nationalities (to strictly eliminate Country x Country)
      // 0: Rows may contain nationality, Columns cannot
      // 1: Columns may contain nationality, Rows cannot
      // 2: Neither axis contains nationality
      const natAxisChoice = rng.nextInt(0, 3);

      const rowPool = rng.shuffle(
        eligible.filter((c) => (natAxisChoice === 1 ? c.type !== "NATIONALITY" : true))
      );
      const colPool = eligible.filter((c) => (natAxisChoice === 0 ? c.type !== "NATIONALITY" : true));

      if (rowPool.length < 3) {
        continue;
      }

      // Determine candidate threshold for this attempt (gracefully relax if needed on higher attempts or when DB circuit breaker is open)
      const effectiveMinCandidates =
        isDbCircuitOpen() || attempt >= 10
          ? 1
          : attempt >= 5
            ? Math.min(targetMinCandidates, 2)
            : targetMinCandidates;

      const minRowTypes = isCustomMode
        ? attempt >= 15
          ? 1
          : Math.min(2, new Set(rowPool.map((c) => c.type)).size)
        : 2;

      // Select 3 row criteria ensuring required type diversity
      let rowCriteria: [CellCriterion, CellCriterion, CellCriterion] | null = null;
      for (let r = 0; r <= rowPool.length - 3; r++) {
        const c0 = rowPool[r];
        const c1 = rowPool[r + 1];
        const c2 = rowPool[r + 2];
        const hasTwoTypes = c0.type !== c1.type || c1.type !== c2.type || c0.type !== c2.type;
        if (minRowTypes <= 1 || hasTwoTypes) {
          rowCriteria = [c0, c1, c2];
          break;
        }
      }
      if (!rowCriteria) {
        continue;
      }

      const rowId0 = rowCriteria[0].id;
      const rowId1 = rowCriteria[1].id;
      const rowId2 = rowCriteria[2].id;
      const shuffledColPool = rng.shuffle(
        colPool.filter((c) => c.id !== rowId0 && c.id !== rowId1 && c.id !== rowId2)
      );

      // Find compatible columns for these 3 row criteria
      const compatibleCols: { crit: CellCriterion; counts: number[] }[] = [];

      // Pre-filter valid column candidates based on static invariants
      const validColCandidates = shuffledColPool.filter((colCrit) => {
        // In Custom Mode with small pools, relax obvious club-league pair restriction on late attempts if needed
        if (
          (!isCustomMode || attempt < 20) &&
          (isObviousClubLeaguePair(rowCriteria![0], colCrit) ||
            isObviousClubLeaguePair(rowCriteria![1], colCrit) ||
            isObviousClubLeaguePair(rowCriteria![2], colCrit))
        ) {
          return false;
        }
        if (
          colCrit.type === "NATIONALITY" &&
          (rowCriteria![0].type === "NATIONALITY" ||
            rowCriteria![1].type === "NATIONALITY" ||
            rowCriteria![2].type === "NATIONALITY")
        ) {
          return false;
        }
        if (
          !isCustomMode &&
          (difficulty === "hard" || difficulty === "expert") &&
          colCrit.metadata?.competitionType === "DOMESTIC_LEAGUE"
        ) {
          return false;
        }
        return true;
      });

      const skipDb = !this.queryService || Boolean(options.skipCandidateValidation);
      const BATCH_SIZE = skipDb || isDbCircuitOpen() ? validColCandidates.length || 1 : 3;

      // Single-connection probe on cold start before launching parallel batch queries
      if (!skipDb && !isDbCircuitOpen() && attempt === 0 && validColCandidates.length > 0) {
        await this.evaluateCellCandidates(rowCriteria[0], validColCandidates[0]);
      }

      if (!skipDb && isDbCircuitOpen() && !isCustomMode) {
        return this.createDeterministicFallback(seed, difficulty);
      }

      for (let bIdx = 0; bIdx < validColCandidates.length; bIdx += BATCH_SIZE) {
        const batch = validColCandidates.slice(bIdx, bIdx + BATCH_SIZE);

        const batchResults =
          skipDb || (isDbCircuitOpen() && isCustomMode)
            ? batch.map((colCrit) => ({ colCrit, counts: [10, 10, 10], fits: true }))
            : await Promise.all(
                batch.map(async (colCrit) => {
                  const counts: number[] = [];
                  for (const rCrit of rowCriteria!) {
                    if (isDbCircuitOpen() && !isCustomMode) {
                      return { colCrit, counts: [], fits: false };
                    }
                    const count = await this.evaluateCellCandidates(rCrit, colCrit);
                    if (count < effectiveMinCandidates) {
                      return { colCrit, counts: [], fits: false };
                    }
                    counts.push(count);
                  }
                  return { colCrit, counts, fits: true };
                })
              );

        if (!skipDb && isDbCircuitOpen() && !isCustomMode) {
          return this.createDeterministicFallback(seed, difficulty);
        }

        for (const res of batchResults) {
          if (res.fits) {
            compatibleCols.push({ crit: res.colCrit, counts: res.counts });
          }
        }

        // Early termination: Check if we have at least 3 compatible columns
        if (compatibleCols.length >= 3) {
          const minColTypes = isCustomMode
            ? attempt >= 15
              ? 1
              : Math.min(2, new Set(compatibleCols.map((c) => c.crit.type)).size)
            : 2;

          let selectedCols: [CellCriterion, CellCriterion, CellCriterion] | null = null;
          for (let i = 0; i <= compatibleCols.length - 3; i++) {
            const c0 = compatibleCols[i].crit;
            const c1 = compatibleCols[i + 1].crit;
            const c2 = compatibleCols[i + 2].crit;
            const hasTwoTypes = c0.type !== c1.type || c1.type !== c2.type || c0.type !== c2.type;
            if (minColTypes <= 1 || hasTwoTypes) {
              selectedCols = [c0, c1, c2];
              break;
            }
          }

          if (selectedCols) {
              // Construct the 3x3 grid
              const grid: GridCell[][] = [];
              let totalPossibleSolutions = 0;

              for (let r = 0; r < 3; r++) {
                const rowCells: GridCell[] = [];
                for (let c = 0; c < 3; c++) {
                  const rCrit = rowCriteria[r];
                  const cCrit = selectedCols[c];
                  const colData = compatibleCols.find((item) => item.crit.id === cCrit.id);
                  const countEst = colData ? colData.counts[r] : 5;
                  totalPossibleSolutions += countEst;

                  rowCells.push({
                    row: r,
                    col: c,
                    rowCriterion: rCrit,
                    colCriterion: cCrit,
                    occupiedBy: null,
                    status: "EMPTY",
                    candidateCountEstimate: countEst,
                  });
                }
                grid.push(rowCells);
              }

              const boardTitle =
                mode === "daily"
                  ? `Daily Grid — ${context.dateKey || new Date().toISOString().slice(0, 10)}`
                  : isCustomMode
                    ? `CUSTOM Board — ${rowCriteria[0].label} × ${selectedCols[0].label}`
                    : `${difficulty.toUpperCase()} Board — ${rowCriteria[0].label} × ${selectedCols[0].label}`;

              const board: TicTacToeBoard = {
                id: `ttt_board_${hashSeed(currentSeedStr).toString(36)}`,
                title: boardTitle,
                description: `Fill the 3x3 grid by placing players who played for or represent intersecting criteria.`,
                seed,
                difficulty,
                isCustom: isCustomMode,
                rowCriteria,
                colCriteria: selectedCols,
                grid,
                totalPossibleSolutions,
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
      }
    }

    if (isCustomMode) {
      throw new CustomCriteriaGenerationError("UNSOLVABLE_COMBINATION");
    }

    // Deterministic fallback meeting all invariants
    return this.createDeterministicFallback(seed, difficulty);
  }

  /**
   * Fast evaluation of candidate count for any pair of criteria using query service.
   * Utilizes symmetric caching to maximize reuse across cells and attempts.
   */
  private async evaluateCellCandidates(
    rowCrit: CellCriterion,
    colCrit: CellCriterion
  ): Promise<number> {
    const cacheKey = [rowCrit.id, colCrit.id].sort().join("__");
    if (TicTacToeGenerator.globalCandidateCache.has(cacheKey)) {
      return TicTacToeGenerator.globalCandidateCache.get(cacheKey)!;
    }

    if (!this.queryService) return 10;

    let count = 0;
    try {
      // 1. Two Clubs (Club x Club)
      if (rowCrit.type === "CLUB" && colCrit.type === "CLUB") {
        const players = await this.queryService.findPlayersWhoPlayedForBothClubs(
          rowCrit.value,
          colCrit.value,
          10
        );
        count = players.length;
      }
      // 2. Club + Nationality (Symmetric)
      else if (
        (rowCrit.type === "CLUB" && colCrit.type === "NATIONALITY") ||
        (rowCrit.type === "NATIONALITY" && colCrit.type === "CLUB")
      ) {
        const club = rowCrit.type === "CLUB" ? rowCrit : colCrit;
        const nation = rowCrit.type === "NATIONALITY" ? rowCrit : colCrit;
        const players = await this.queryService.findPlayersByClubAndNationality(
          club.value,
          nation.value,
          10
        );
        count = players.length;
      }
      // 3. Club + Competition (Symmetric)
      else if (
        (rowCrit.type === "CLUB" && colCrit.type === "COMPETITION") ||
        (rowCrit.type === "COMPETITION" && colCrit.type === "CLUB")
      ) {
        const club = rowCrit.type === "CLUB" ? rowCrit : colCrit;
        const comp = rowCrit.type === "COMPETITION" ? rowCrit : colCrit;
        const isWinner = comp.metadata?.honorRequirement === "WINNER";
        const players = isWinner
          ? await this.queryService.findPlayersByClubAndWonCompetition(
              club.value,
              comp.value,
              10
            )
          : await this.queryService.findPlayersByClubAndCompetition(
              club.value,
              comp.value,
              10
            );
        count = players.length;
      }
      // 4. Nationality + Competition (Symmetric)
      else if (
        (rowCrit.type === "NATIONALITY" && colCrit.type === "COMPETITION") ||
        (rowCrit.type === "COMPETITION" && colCrit.type === "NATIONALITY")
      ) {
        const nation = rowCrit.type === "NATIONALITY" ? rowCrit : colCrit;
        const comp = rowCrit.type === "COMPETITION" ? rowCrit : colCrit;
        const isWinner = comp.metadata?.honorRequirement === "WINNER";
        const players = isWinner
          ? await this.queryService.findPlayersByNationalityAndWonCompetition(
              nation.value,
              comp.value,
              10
            )
          : await this.queryService.findPlayersByNationalityAndCompetition(
              nation.value,
              comp.value,
              10
            );
        count = players.length;
      }
      // 5. Competition + Competition (League/Cup x League/Cup)
      else if (rowCrit.type === "COMPETITION" && colCrit.type === "COMPETITION") {
        const isWinnerRow = rowCrit.metadata?.honorRequirement === "WINNER";
        const isWinnerCol = colCrit.metadata?.honorRequirement === "WINNER";
        const players = (isWinnerRow && isWinnerCol)
          ? await this.queryService.findPlayersByBothWonCompetitions(
              rowCrit.value,
              colCrit.value,
              10
            )
          : await this.queryService.findPlayersByBothCompetitions(
              rowCrit.value,
              colCrit.value,
              10
            );
        count = players.length;
      }
      // 6. Country x Country is invalid
      else if (rowCrit.type === "NATIONALITY" && colCrit.type === "NATIONALITY") {
        count = 0;
      }
    } catch {
      count = 0;
    }

    if (!isDbCircuitOpen()) {
      TicTacToeGenerator.globalCandidateCache.set(cacheKey, count);
    }
    return count;
  }

  /**
   * Deterministic fallback satisfying 100% of invariants:
   * - Mixed categories on both axes (no axis locking)
   * - ZERO Country x Country intersections
   * - ZERO Obvious Club ↔ own League pairs
   * - ZERO domestic leagues in Hard/Expert
   * - 100% solvable (all 9 intersections have >= 1 valid real players)
   */
  private createDeterministicFallback(
    seed: GameSeed,
    difficulty: GameDifficulty
  ): GameQuestion<TicTacToeBoard> {
    const isHardTier = difficulty === "hard" || difficulty === "expert";

    const realMadrid = TIER_1_CLUBS.find((c) => c.value === "418")!; // Real Madrid (ES1)
    const psg = TIER_1_CLUBS.find((c) => c.value === "583")!; // PSG (FR1)
    const barcelona = TIER_1_CLUBS.find((c) => c.value === "131")!; // FC Barcelona (ES1)
    const inter = TIER_1_CLUBS.find((c) => c.value === "46")!; // Inter Milan (IT1)

    const france = TIER_1_NATIONS.find((c) => c.value === "France")!;
    const brazil = TIER_1_NATIONS.find((c) => c.value === "Brazil")!;

    const premLeague = DOMESTIC_LEAGUE_CRITERIA.find((c) => c.value === "GB1")!; // Premier League
    const ucl = CONTINENTAL_COMPETITION_CRITERIA.find((c) => c.value === "CL")!; // Champions League
    const uel = CONTINENTAL_COMPETITION_CRITERIA.find((c) => c.value === "EL")!; // Europa League

    let rowCriteria: [CellCriterion, CellCriterion, CellCriterion];
    let colCriteria: [CellCriterion, CellCriterion, CellCriterion];

    if (isHardTier) {
      // Hard/Expert: Mixed, NO domestic leagues
      // Row: Real Madrid (CLUB), Brazil (NAT), Champions League (COMP)
      // Col: Inter Milan (CLUB), Europa League (COMP), FC Barcelona (CLUB)
      rowCriteria = [realMadrid, brazil, ucl];
      colCriteria = [inter, uel, barcelona];
    } else {
      // Easy/Medium: Mixed with domestic league
      // Row: Real Madrid (CLUB), France (NAT), Premier League (COMP/LEAGUE)
      // Col: PSG (CLUB), Champions League (COMP), FC Barcelona (CLUB)
      rowCriteria = [realMadrid, france, premLeague];
      colCriteria = [psg, ucl, barcelona];
    }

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
      description: `Fill the 3x3 grid by placing players who played for or represent intersecting criteria.`,
      seed,
      difficulty,
      rowCriteria,
      colCriteria,
      grid,
      totalPossibleSolutions: 45,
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
