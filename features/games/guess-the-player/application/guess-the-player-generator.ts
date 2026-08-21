/**
 * Guess the Player Question Generator
 * Implements IGameGenerator contract with deterministic candidate selection,
 * rich career resolution, and authoritative honors parsing.
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md and 09_FOOTBALL_DOMAIN.md
 */

import type {
  GameDifficulty,
  GameMode,
  GameQuestion,
  GameSeed,
  GameType,
  IGameGenerator,
  SeededGenerationContext,
} from "../../core";
import { SeededRandomSource } from "../../../football-data";
import type {
  IPlayerRepository,
  Player,
  PlayerClubHistory,
  PlayerHonor,
  PlayerNationalTeamHistory,
} from "../../../football-data";
import { getGuessDifficultyConfig } from "../domain/difficulty";
import { deriveProgressionState } from "../domain/rules";
import type {
  CareerPathClubStep,
  ClueItem,
  GuessTargetPlayerDto,
  GuessThePlayerQuestionContent,
} from "../domain/types";

export interface GuessThePlayerGeneratorOptions {
  difficulty?: GameDifficulty;
  mode?: GameMode;
  dateKey?: string;
}

export interface GeneratedPlayerGamePackage {
  question: GameQuestion<GuessThePlayerQuestionContent>;
  targetPlayer: GuessTargetPlayerDto;
  allClues: ClueItem[];
  fullCareerTimeline: CareerPathClubStep[];
}

function hashSeedToNumber(seed: GameSeed): number {
  if (typeof seed === "number") return Math.abs(Math.floor(seed)) || 42;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash) || 42;
}

export class GuessThePlayerGenerator
  implements IGameGenerator<GuessThePlayerGeneratorOptions, GuessThePlayerQuestionContent>
{
  readonly gameType: GameType = "guess-the-player";

  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly fallbackRepo?: IPlayerRepository
  ) {}

  /**
   * Generates a deterministic Guess the Player puzzle from context.
   */
  async generate(
    context: SeededGenerationContext,
    config?: GuessThePlayerGeneratorOptions
  ): Promise<GameQuestion<GuessThePlayerQuestionContent>> {
    const pkg = await this.generateGamePackage(context, config);
    return pkg.question;
  }

  /**
   * Generates full game package including authoritative server target and client puzzle question.
   */
  async generateGamePackage(
    context: SeededGenerationContext,
    config?: GuessThePlayerGeneratorOptions
  ): Promise<GeneratedPlayerGamePackage> {
    const difficulty: GameDifficulty = context.difficulty || config?.difficulty || "medium";
    const mode: GameMode = context.mode || config?.mode || "single-player";
    const seed = context.seed || `seed_${Date.now()}`;
    const diffConfig = getGuessDifficultyConfig(difficulty);

    const numericSeed = hashSeedToNumber(seed);
    const rng = new SeededRandomSource(numericSeed);

    // 1. Fetch Candidate Players matching difficulty
    const candidatePlayer = await this.selectCandidatePlayer(difficulty, rng);

    // 2. Fetch full relational data (Clubs, Honors, National Teams)
    const [clubHistory, honors, nationalTeams] = await Promise.all([
      this.playerRepository.getClubHistory(candidatePlayer.id),
      this.playerRepository.getPlayerHonors(candidatePlayer.id),
      this.playerRepository.getNationalTeamHistory(candidatePlayer.id),
    ]);

    // 3. Build normalized Career Path Timeline
    const fullCareerTimeline = this.buildCareerTimeline(candidatePlayer, clubHistory);

    // 4. Build Authoritative Honors Summary (strictly WINNER semantics)
    const { honorsList, honorsSummary } = this.buildHonorsSummary(honors, candidatePlayer.trophiesWon);

    // 5. Build Progressive Clue Series
    const allClues = this.buildClueSeries(
      candidatePlayer,
      fullCareerTimeline,
      honorsSummary,
      nationalTeams
    );

    // 6. Build Target Player DTO
    const targetPlayer: GuessTargetPlayerDto = {
      id: candidatePlayer.id,
      fullName: candidatePlayer.fullName,
      displayName: candidatePlayer.displayName || candidatePlayer.fullName,
      slug: candidatePlayer.slug,
      avatarUrl: candidatePlayer.avatarUrl,
      avatarInitial: (candidatePlayer.displayName || candidatePlayer.fullName || "FB")
        .slice(0, 2)
        .toUpperCase(),
      nationality: {
        id: candidatePlayer.nationality?.id || candidatePlayer.nationalityId,
        name: candidatePlayer.nationality?.name || "International",
        code: candidatePlayer.nationality?.code || "GL",
        flagEmoji: candidatePlayer.nationality?.flagEmoji || "🌐",
      },
      positionCategory: candidatePlayer.positionCategory,
      specificPosition: candidatePlayer.specificPosition || candidatePlayer.positionCategory,
      preferredFoot: candidatePlayer.preferredFoot || "Right",
      dateOfBirth: candidatePlayer.dateOfBirth ? candidatePlayer.dateOfBirth.toISOString() : null,
      birthYear: candidatePlayer.dateOfBirth
        ? new Date(candidatePlayer.dateOfBirth).getFullYear()
        : null,
      currentClubId: candidatePlayer.currentClubId,
      currentClubName: fullCareerTimeline.find((c) => c.isCurrent)?.clubName || null,
      marketValueEur: candidatePlayer.marketValueEur,
      highestMarketValueEur: candidatePlayer.highestMarketValueEur,
      isRetired: candidatePlayer.isRetired,
      careerTimeline: fullCareerTimeline,
      honors: honorsList,
      honorsSummary,
      totalClubs: fullCareerTimeline.length,
    };

    // 7. Derive Initial Client-Safe State (Attempt 0)
    const { unlockedClues, careerPath } = deriveProgressionState(
      allClues,
      fullCareerTimeline,
      0,
      difficulty
    );

    const questionContent: GuessThePlayerQuestionContent = {
      questionId: `gtp_q_${numericSeed}`,
      seed,
      difficulty,
      mode,
      maxAttempts: diffConfig.maxAttempts,
      totalClues: allClues.length,
      initialUnlockedClues: unlockedClues,
      initialCareerPath: careerPath,
    };

    return {
      question: {
        id: questionContent.questionId,
        gameType: this.gameType,
        difficulty,
        seed,
        createdAt: Date.now(),
        content: questionContent,
      },
      targetPlayer,
      allClues,
      fullCareerTimeline,
    };
  }

  // ==========================================
  // INTERNAL CANDIDATE SELECTION
  // ==========================================

  private async selectCandidatePlayer(
    difficulty: GameDifficulty,
    rng: SeededRandomSource
  ): Promise<Player> {
    const diffConfig = getGuessDifficultyConfig(difficulty);

    try {
      // 1. Fetch candidate pool from active repository
      let candidates = await this.playerRepository.getAll(500, 0);

      if ((!candidates || candidates.length === 0) && this.fallbackRepo) {
        candidates = await this.fallbackRepo.getAll(500, 0);
      }

      // Filter out invalid or incomplete profiles
      const validPool = candidates.filter((p) => {
        const hasName = Boolean(p.displayName || p.fullName);
        const hasNat = Boolean(p.nationalityId || p.nationality?.name);
        return hasName && hasNat;
      });

      // Filter by difficulty criteria (clubs count in career)
      let tierPool = validPool.filter((p) => {
        const clubsCount = p.clubHistory?.length || (p.currentClubId ? 1 : 0);
        return clubsCount >= diffConfig.minClubsInCareer;
      });

      if (tierPool.length === 0) {
        tierPool = validPool;
      }

      // Sort deterministically by canonical ID so index order is stable
      tierPool.sort((a, b) => a.id.localeCompare(b.id));

      if (tierPool.length > 0) {
        const picked = rng.pickOne(tierPool);
        if (picked) return picked;
      }
    } catch {
      // Fall through to fallback
    }

    if (this.fallbackRepo) {
      const fallbackList = await this.fallbackRepo.getAll(150, 0);
      const sorted = [...fallbackList].sort((a, b) => a.id.localeCompare(b.id));
      const picked = rng.pickOne(sorted);
      if (picked) return picked;
    }

    // Emergency default superstar if all stores fail
    return {
      id: "lionel-messi",
      slug: "lionel-messi",
      fullName: "Lionel Andrés Messi Cuccittini",
      displayName: "Lionel Messi",
      nationalityId: "argentina",
      nationality: {
        id: "argentina",
        name: "Argentina",
        code: "AR",
        flagEmoji: "🇦🇷",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      positionCategory: "Forward",
      specificPosition: "Right Winger",
      preferredFoot: "Left",
      marketValueEur: 30_000_000,
      highestMarketValueEur: 180_000_000,
      isRetired: false,
      trophiesWon: ["Champions League", "La Liga", "World Cup", "Copa America", "Ligue 1"],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // ==========================================
  // TIMELINE & HONORS RESOLUTION
  // ==========================================

  private buildCareerTimeline(
    player: Player,
    clubHistory: PlayerClubHistory[]
  ): CareerPathClubStep[] {
    if (clubHistory && clubHistory.length > 0) {
      // Sort chronologically by startYear
      const sorted = [...clubHistory].sort((a, b) => a.startYear - b.startYear);
      const steps: CareerPathClubStep[] = [];

      for (let i = 0; i < sorted.length; i++) {
        const item = sorted[i];
        const clubName = item.club?.name || item.clubId;
        const clubShortName = item.club?.shortName || clubName;

        steps.push({
          stepIndex: i + 1,
          clubId: item.clubId,
          clubName,
          clubShortName,
          clubLogoUrl: item.club?.logoUrl || null,
          startYear: item.startYear,
          endYear: item.endYear || (item.isCurrent ? null : item.startYear),
          isCurrent: item.isCurrent,
          isLoan: false,
          isHidden: false,
        });
      }

      return steps;
    }

    // If no club history records, fallback to current club or default
    return [
      {
        stepIndex: 1,
        clubId: player.currentClubId || "club_current",
        clubName: player.currentClubId || "FC International",
        clubShortName: player.currentClubId || "FCI",
        clubLogoUrl: null,
        startYear: player.createdAt ? player.createdAt.getFullYear() : 2020,
        endYear: null,
        isCurrent: !player.isRetired,
        isLoan: false,
        isHidden: false,
      },
    ];
  }

  private buildHonorsSummary(
    honors: PlayerHonor[],
    trophiesWon: string[] = []
  ): {
    honorsList: Array<{ competitionName: string; season: number; honorType: string }>;
    honorsSummary: string[];
  } {
    const list: Array<{ competitionName: string; season: number; honorType: string }> = [];
    const counts = new Map<string, { count: number; name: string }>();

    if (honors && honors.length > 0) {
      for (const h of honors) {
        if (h.honorType === "WINNER") {
          const compName = h.competition?.name || h.competitionId;
          list.push({
            competitionName: compName,
            season: h.season,
            honorType: "WINNER",
          });

          const current = counts.get(compName) || { count: 0, name: compName };
          current.count += 1;
          counts.set(compName, current);
        }
      }
    }

    // Combine with trophiesWon array if honors table is sparse
    if (counts.size === 0 && trophiesWon && trophiesWon.length > 0) {
      for (const trophy of trophiesWon) {
        const current = counts.get(trophy) || { count: 0, name: trophy };
        current.count += 1;
        counts.set(trophy, current);
      }
    }

    const honorsSummary: string[] = [];
    for (const [, item] of counts.entries()) {
      const label = item.count > 1 ? `${item.count}x ${item.name} Winner` : `${item.name} Winner`;
      honorsSummary.push(label);
    }

    return {
      honorsList: list,
      honorsSummary,
    };
  }

  // ==========================================
  // PROGRESSIVE CLUE GENERATION
  // ==========================================

  private buildClueSeries(
    player: Player,
    career: CareerPathClubStep[],
    honorsSummary: string[],
    nationalTeams: PlayerNationalTeamHistory[]
  ): ClueItem[] {
    const clues: ClueItem[] = [];
    let level = 1;

    // 1. Nationality Clue
    const nat = player.nationality;
    const flag = nat?.flagEmoji || "🌐";
    const natName = nat?.name || "International";
    clues.push({
      id: "clue_nationality",
      type: "NATIONALITY",
      level: level++,
      titleKey: "game.guessThePlayer.clues.nationality",
      label: `${flag} ${natName}`,
      sublabel: nat?.continent ?? undefined,
      badgeIcon: flag,
      isUnlocked: true,
      metadata: {
        countryCode: nat?.code,
        flagEmoji: flag,
      },
    });

    // 2. Position & Preferred Foot Clue
    const pos = player.positionCategory || "Midfielder";
    const specificPos = player.specificPosition ? ` (${player.specificPosition})` : "";
    const foot = player.preferredFoot && player.preferredFoot !== "Unknown" ? ` · ${player.preferredFoot}-footed` : "";
    clues.push({
      id: "clue_position",
      type: "POSITION_FOOT",
      level: level++,
      titleKey: "game.guessThePlayer.clues.position",
      label: `${pos}${specificPos}`,
      sublabel: foot ? `${player.preferredFoot}-footed` : undefined,
      badgeIcon: "⚽",
      isUnlocked: false,
      metadata: {
        positionCategory: pos,
        specificPosition: player.specificPosition ?? undefined,
        preferredFoot: player.preferredFoot ?? undefined,
      },
    });

    // 3. Birth Year / Era Clue
    const birthYear = player.dateOfBirth
      ? new Date(player.dateOfBirth).getFullYear()
      : null;
    const currentYear = new Date().getFullYear();
    const age = birthYear ? currentYear - birthYear : null;
    const eraLabel = birthYear
      ? `Born in ${birthYear}${age ? ` (Age ${age})` : ""}`
      : "Active Era Footballer";

    clues.push({
      id: "clue_era",
      type: "BIRTH_ERA",
      level: level++,
      titleKey: "game.guessThePlayer.clues.birthEra",
      label: eraLabel,
      sublabel: player.heightCm ? `Height: ${player.heightCm} cm` : undefined,
      badgeIcon: "📅",
      isUnlocked: false,
      metadata: {
        birthYear: birthYear || undefined,
        age: age || undefined,
      },
    });

    // 4. Honors / Trophies Won Clue
    if (honorsSummary.length > 0) {
      const topHonors = honorsSummary.slice(0, 3).join(", ");
      clues.push({
        id: "clue_honors",
        type: "HONORS_WON",
        level: level++,
        titleKey: "game.guessThePlayer.clues.honors",
        label: topHonors,
        sublabel: honorsSummary.length > 3 ? `+${honorsSummary.length - 3} more major trophies` : undefined,
        badgeIcon: "🏆",
        isUnlocked: false,
        metadata: {
          trophiesCount: honorsSummary.length,
        },
      });
    }

    // 5. Career Path Summary Clue
    const totalClubs = career.length;
    const firstClub = career[0]?.clubName || "Youth Academy";
    const careerYears =
      career[0] && career[career.length - 1]
        ? `${career[0].startYear}–${career[career.length - 1].endYear || "Present"}`
        : "";

    clues.push({
      id: "clue_career_overview",
      type: "CAREER_PATH",
      level: level++,
      titleKey: "game.guessThePlayer.clues.careerPath",
      label: `${totalClubs} Clubs across career ${careerYears ? `(${careerYears})` : ""}`,
      sublabel: `Debut Club: ${firstClub}`,
      badgeIcon: "🏟️",
      isUnlocked: false,
      metadata: {
        clubsCount: totalClubs,
      },
    });

    // 6. Market Value / International Caps Clue
    const peakValue = player.highestMarketValueEur || player.marketValueEur;
    const formattedValue = peakValue
      ? `€${(peakValue / 1_000_000).toFixed(1)}M Peak Market Value`
      : null;
    const nt = nationalTeams[0];
    const ntLabel = nt?.caps ? `${nt.caps} International Caps` : null;

    if (formattedValue || ntLabel) {
      clues.push({
        id: "clue_peak_value",
        type: "MARKET_VALUE_PEAK",
        level: level++,
        titleKey: "game.guessThePlayer.clues.peakValue",
        label: formattedValue || ntLabel || "Top Tier International Profile",
        sublabel: formattedValue && ntLabel ? ntLabel : undefined,
        badgeIcon: "💎",
        isUnlocked: false,
        metadata: {
          marketValueEur: peakValue || undefined,
          capsCount: nt?.caps,
        },
      });
    }

    return clues;
  }
}
