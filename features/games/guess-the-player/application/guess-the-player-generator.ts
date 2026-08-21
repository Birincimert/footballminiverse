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
import { calculatePlayerPopularityScore, getUnicodeFlagEmoji } from "../domain/popularity";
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
    const seed = context.seed || `seed_${Date.now()}`;
    const diffConfig = getGuessDifficultyConfig(difficulty);

    const numericSeed = hashSeedToNumber(seed);
    const rng = new SeededRandomSource(numericSeed);

    // 1. Fetch Candidate Players matching difficulty popularity tier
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

    // 5. Calculate Player Popularity Score
    const allClubIds = [
      ...fullCareerTimeline.map((c) => c.clubId),
      ...(candidatePlayer.currentClubId ? [candidatePlayer.currentClubId] : []),
    ];
    const popularityScore = calculatePlayerPopularityScore({
      marketValueEur: candidatePlayer.marketValueEur,
      highestMarketValueEur: candidatePlayer.highestMarketValueEur,
      trophiesWon: candidatePlayer.trophiesWon,
      honorsCount: honors.length,
      clubIds: allClubIds,
      appearancesCount: fullCareerTimeline.length * 30,
    });

    // 6. Build Progressive Clue Series
    const allClues = this.buildClueSeries(
      candidatePlayer,
      fullCareerTimeline,
      honorsSummary,
      nationalTeams
    );

    // 7. Resolve guaranteed country flag emoji
    const flagEmoji = getUnicodeFlagEmoji(
      candidatePlayer.nationality?.code || candidatePlayer.nationality?.id || candidatePlayer.nationalityId
    );

    // 8. Build Target Player DTO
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
        flagEmoji,
      },
      positionCategory: candidatePlayer.positionCategory,
      specificPosition: candidatePlayer.specificPosition || candidatePlayer.positionCategory,
      preferredFoot: candidatePlayer.preferredFoot || "Right",
      dateOfBirth: candidatePlayer.dateOfBirth ? candidatePlayer.dateOfBirth.toISOString() : null,
      birthYear: candidatePlayer.dateOfBirth
        ? new Date(candidatePlayer.dateOfBirth).getFullYear()
        : null,
      currentClubId: candidatePlayer.currentClubId,
      currentClubName: fullCareerTimeline.find((c) => c.isCurrent)?.clubName || (candidatePlayer.isRetired ? "Retired" : null),
      marketValueEur: candidatePlayer.marketValueEur,
      highestMarketValueEur: candidatePlayer.highestMarketValueEur,
      isRetired: candidatePlayer.isRetired,
      popularityScore,
      careerTimeline: fullCareerTimeline,
      honors: honorsList,
      honorsSummary,
      totalClubs: fullCareerTimeline.length,
    };

    // 9. Derive initial progression state (Masked for client)
    const { unlockedClues, careerPath } = deriveProgressionState(
      allClues,
      fullCareerTimeline,
      0,
      difficulty
    );

    // 10. Assemble Question Package (Authoritatively safe question content)
    const questionContent: GuessThePlayerQuestionContent = {
      targetPlayerId: candidatePlayer.id,
      initialUnlockedClues: unlockedClues,
      allClues,
      careerPath,
      fullCareerTimeline,
      difficulty,
      maxAttempts: diffConfig.maxAttempts,
      popularityScore,
    };

    const question: GameQuestion<GuessThePlayerQuestionContent> = {
      id: `gtp_${candidatePlayer.id}_${seed}`,
      gameType: "guess-the-player",
      difficulty,
      seed,
      content: questionContent,
      createdAt: Date.now(),
    };

    return {
      question,
      targetPlayer,
      allClues,
      fullCareerTimeline,
    };
  }

  // ==========================================
  // CANDIDATE PLAYER SELECTION (POPULARITY-TIERED)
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
        const hasPos = Boolean(p.positionCategory);
        return hasName && hasNat && hasPos;
      });

      // Score each candidate player with Popularity Engine
      const scoredPlayers = validPool.map((p) => {
        const clubIds = [
          ...(p.clubHistory?.map((ch) => ch.clubId) || []),
          ...(p.currentClubId ? [p.currentClubId] : []),
        ];
        const score = calculatePlayerPopularityScore({
          marketValueEur: p.marketValueEur,
          highestMarketValueEur: p.highestMarketValueEur,
          trophiesWon: p.trophiesWon,
          honorsCount: p.trophiesWon?.length || 0,
          clubIds,
          appearancesCount: p.clubHistory?.length ? p.clubHistory.length * 30 : 25,
        });
        return { player: p, score };
      });

      // Bucket players matching difficulty popularity boundaries
      let tierPool = scoredPlayers
        .filter(
          ({ score }) =>
            score >= diffConfig.minPopularity && score <= diffConfig.maxPopularity
        )
        .map(({ player }) => player);

      // Graceful fallback if exact bucket has too few players in isolated test runs
      if (tierPool.length === 0) {
        if (difficulty === "easy") {
          scoredPlayers.sort((a, b) => b.score - a.score);
          tierPool = scoredPlayers.slice(0, 15).map((s) => s.player);
        } else if (difficulty === "expert") {
          scoredPlayers.sort((a, b) => a.score - b.score);
          tierPool = scoredPlayers.slice(0, 25).map((s) => s.player);
        } else if (difficulty === "hard") {
          const hardPool = scoredPlayers.filter((s) => s.score < 50);
          tierPool = hardPool.length > 0 ? hardPool.map((s) => s.player) : validPool;
        } else {
          tierPool = validPool;
        }
      }

      // Sort deterministically by canonical ID so index order is 100% stable
      tierPool.sort((a, b) => a.id.localeCompare(b.id));

      if (tierPool.length > 0) {
        const picked = rng.pickOne(tierPool);
        if (picked) return picked;
      }
    } catch {
      // Fall through to fallback
    }

    if (this.fallbackRepo) {
      const fallbackList = await this.fallbackRepo.getAll(500, 0);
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
  // CAREER PATH RESOLUTION
  // ==========================================

  private buildCareerTimeline(
    player: Player,
    clubHistory: PlayerClubHistory[]
  ): CareerPathClubStep[] {
    const steps: CareerPathClubStep[] = [];

    // If explicit club history is available, sort chronologically
    if (clubHistory && clubHistory.length > 0) {
      const sorted = [...clubHistory].sort(
        (a, b) => (a.startYear || 2000) - (b.startYear || 2000)
      );

      sorted.forEach((ch, idx) => {
        const clubName = ch.club?.name || `Club ${ch.clubId}`;
        const clubShort = ch.club?.shortName || clubName;
        steps.push({
          stepIndex: idx + 1,
          clubId: ch.clubId,
          clubName,
          clubShortName: clubShort,
          clubLogoUrl: ch.club?.logoUrl || null,
          startYear: ch.startYear || 2010,
          endYear: ch.endYear || (ch.isCurrent ? null : ch.startYear),
          isCurrent: ch.isCurrent || (idx === sorted.length - 1 && !ch.endYear),
          isLoan: Boolean((ch as { isLoan?: boolean }).isLoan),
          isHidden: false,
        });
      });
    }

    // Fallback if player only has currentClubId
    if (steps.length === 0 && player.currentClubId) {
      steps.push({
        stepIndex: 1,
        clubId: player.currentClubId,
        clubName: "Current Professional Club",
        clubShortName: "Current Club",
        clubLogoUrl: null,
        startYear: 2022,
        endYear: null,
        isCurrent: true,
        isHidden: false,
      });
    }

    // Secondary fallback for legends/historical players
    if (steps.length === 0) {
      steps.push({
        stepIndex: 1,
        clubId: "career_club_primary",
        clubName: "Primary Professional Club",
        clubShortName: "Primary Club",
        clubLogoUrl: null,
        startYear: 2015,
        endYear: player.isRetired ? 2023 : null,
        isCurrent: !player.isRetired,
        isHidden: false,
      });
    }

    return steps;
  }

  // ==========================================
  // HONORS SUMMARY (WINNER SEMANTICS)
  // ==========================================

  private buildHonorsSummary(
    honors: PlayerHonor[],
    trophiesWonFallback?: string[]
  ): {
    honorsList: Array<{ competitionName: string; season: number; honorType: string }>;
    honorsSummary: string[];
  } {
    const list: Array<{ competitionName: string; season: number; honorType: string }> = [];
    const countMap = new Map<string, number>();

    if (honors && honors.length > 0) {
      for (const h of honors) {
        if (h.honorType?.toUpperCase() === "WINNER") {
          const compName = h.competition?.name || "Major Title";
          list.push({
            competitionName: compName,
            season: h.season || 2020,
            honorType: "WINNER",
          });
          countMap.set(compName, (countMap.get(compName) || 0) + 1);
        }
      }
    }

    if (list.length === 0 && trophiesWonFallback && trophiesWonFallback.length > 0) {
      for (const trophy of trophiesWonFallback) {
        list.push({
          competitionName: trophy,
          season: 2022,
          honorType: "WINNER",
        });
        countMap.set(trophy, (countMap.get(trophy) || 0) + 1);
      }
    }

    const honorsSummary: string[] = [];
    countMap.forEach((count, compName) => {
      honorsSummary.push(`${count > 1 ? `${count}x ` : ""}${compName} Winner`);
    });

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

    // 1. Nationality Clue with guaranteed Unicode Flag Emoji
    const nat = player.nationality;
    const flag = getUnicodeFlagEmoji(nat?.code || nat?.id || player.nationalityId);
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

    // 4. Current Club / Playing Status Clue (Replacing Career Summary)
    const isRetired = player.isRetired || false;
    const currentClubStep = career.find((c) => c.isCurrent);
    const currentClubName = currentClubStep?.clubName || (player.currentClubId ? "Active Club" : null);

    if (isRetired) {
      clues.push({
        id: "clue_current_club",
        type: "CURRENT_CLUB",
        level: level++,
        titleKey: "game.guessThePlayer.clues.currentClub",
        label: "Retired",
        sublabel: "Former Professional",
        badgeIcon: "⚽",
        isUnlocked: false,
        metadata: {
          isRetired: true,
          currentClubName: "Retired",
        },
      });
    } else if (currentClubName) {
      const years = currentClubStep?.startYear ? `${currentClubStep.startYear}–Present` : "Active";
      clues.push({
        id: "clue_current_club",
        type: "CURRENT_CLUB",
        level: level++,
        titleKey: "game.guessThePlayer.clues.currentClub",
        label: currentClubName,
        sublabel: years,
        badgeIcon: "🏟️",
        isUnlocked: false,
        metadata: {
          isRetired: false,
          currentClubId: currentClubStep?.clubId || player.currentClubId || undefined,
          currentClubName: currentClubName,
          startYear: currentClubStep?.startYear,
        },
      });
    } else {
      clues.push({
        id: "clue_current_club",
        type: "CURRENT_CLUB",
        level: level++,
        titleKey: "game.guessThePlayer.clues.currentClub",
        label: "Active Player",
        sublabel: "Professional Footballer",
        badgeIcon: "🏟️",
        isUnlocked: false,
        metadata: {
          isRetired: false,
          currentClubName: "Active Player",
        },
      });
    }

    // 5. Honors / Trophies Won Clue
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
    } else {
      clues.push({
        id: "clue_honors",
        type: "HONORS_WON",
        level: level++,
        titleKey: "game.guessThePlayer.clues.honors",
        label: "Domestic Competitor",
        sublabel: "Professional Career",
        badgeIcon: "🏆",
        isUnlocked: false,
        metadata: {
          trophiesCount: 0,
        },
      });
    }

    // 6. Market Value / International Caps Clue
    const peakValue = player.highestMarketValueEur || player.marketValueEur;
    const formattedValue = peakValue && peakValue >= 1_000_000
      ? `€${(peakValue / 1_000_000).toFixed(1)}M Peak Valuation`
      : peakValue
      ? `€${(peakValue / 1_000).toFixed(0)}k Peak Valuation`
      : null;
    const nt = nationalTeams[0];
    const ntLabel = nt?.caps ? `${nt.caps} International Caps` : null;

    clues.push({
      id: "clue_peak_value",
      type: "MARKET_VALUE_PEAK",
      level: level++,
      titleKey: "game.guessThePlayer.clues.peakValue",
      label: formattedValue || ntLabel || "Top Flight Valuation",
      sublabel: formattedValue && ntLabel ? ntLabel : undefined,
      badgeIcon: "💎",
      isUnlocked: false,
      metadata: {
        marketValueEur: peakValue || undefined,
        capsCount: nt?.caps,
      },
    });

    return clues;
  }
}
