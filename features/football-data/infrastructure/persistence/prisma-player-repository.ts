/**
 * Prisma Player Repository Implementation
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type {
  Club as PrismaClub,
  Country as PrismaCountry,
  NationalTeam as PrismaNationalTeam,
  Player as PrismaPlayer,
  PlayerClub as PrismaPlayerClub,
  PlayerNationalTeam as PrismaPlayerNationalTeam,
  Prisma,
  PrismaClient,
  Transfer as PrismaTransfer,
} from "@prisma/client";
import type {
  Player,
  PlayerClubHistory,
  PlayerNationalTeamHistory,
  Transfer,
} from "../../domain/entities";
import type {
  IPlayerRepository,
  PlayerEligibilityFilter,
  PlayerSearchOptions,
  PlayerSearchResult,
  RandomPlayerCriteria,
} from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";
import type { RandomSource } from "../../domain/random-source";
import { defaultRandomSource } from "../../domain/random-source";
import { calculatePlayerMatchRank, normalizeSearchText } from "../search/text-normalizer";
import { InMemoryPlayerRepository } from "./in-memory-player-repository";
import { CURATED_FALLBACK_PLAYERS } from "./curated-fallback-data";

type PrismaPlayerWithRelations = PrismaPlayer & {
  nationality?: PrismaCountry | null;
  playerClubs?: Array<PrismaPlayerClub & { club?: PrismaClub | null }>;
};

export class PrismaPlayerRepository implements IPlayerRepository {
  private readonly db: PrismaClient;
  private readonly randomSource: RandomSource;
  private readonly fallbackRepo: InMemoryPlayerRepository;

  constructor(db: PrismaClient, randomSource: RandomSource = defaultRandomSource) {
    this.db = db;
    this.randomSource = randomSource;
    this.fallbackRepo = new InMemoryPlayerRepository(
      CURATED_FALLBACK_PLAYERS,
      [],
      [],
      randomSource
    );
  }

  private mapPrismaPlayer(record: PrismaPlayerWithRelations): Player {
    return {
      id: record.id,
      slug: record.slug,
      firstName: record.firstName,
      lastName: record.lastName,
      fullName: record.fullName,
      displayName: record.displayName,
      knownAs: record.knownAs,
      dateOfBirth: record.dateOfBirth,
      countryOfBirth: record.countryOfBirth,
      cityOfBirth: record.cityOfBirth,
      nationalityId: record.nationalityId,
      nationality: record.nationality
        ? {
            id: record.nationality.id,
            name: record.nationality.name,
            code: record.nationality.code,
            flagEmoji: record.nationality.flagEmoji,
            flagUrl: record.nationality.flagUrl,
            continent: record.nationality.continent,
            subContinent: record.nationality.subContinent,
            createdAt: record.nationality.createdAt,
            updatedAt: record.nationality.updatedAt,
          }
        : undefined,
      heightCm: record.heightCm,
      preferredFoot: record.preferredFoot as PreferredFoot,
      positionCategory: record.positionCategory as PositionCategory,
      specificPosition: record.specificPosition,
      avatarUrl: record.avatarUrl,
      currentClubId: record.currentClubId,
      marketValueEur: record.marketValueEur,
      highestMarketValueEur: record.highestMarketValueEur,
      isRetired: record.isRetired,
      trophiesWon: record.trophiesWon ?? [],
      clubHistory: record.playerClubs?.map((pc) => ({
        id: pc.id,
        playerId: pc.playerId,
        clubId: pc.clubId,
        club: pc.club
          ? {
              id: pc.club.id,
              name: pc.club.name,
              shortName: pc.club.shortName,
              countryId: pc.club.countryId,
              logoUrl: pc.club.logoUrl,
              foundedYear: pc.club.foundedYear,
              stadium: pc.club.stadium,
              primaryColor: pc.club.primaryColor,
              createdAt: pc.club.createdAt,
              updatedAt: pc.club.updatedAt,
            }
          : undefined,
        startDate: pc.startDate,
        endDate: pc.endDate,
        startYear: pc.startYear,
        endYear: pc.endYear,
        shirtNumber: pc.shirtNumber,
        isCurrent: pc.isCurrent,
        createdAt: pc.createdAt,
        updatedAt: pc.updatedAt,
      })),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  async getById(id: string): Promise<Player | null> {
    try {
      const record = await this.db.player.findUnique({
        where: { id },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
            orderBy: { startYear: "asc" },
          },
        },
      });

      if (!record) return this.fallbackRepo.getById(id);
      return this.mapPrismaPlayer(record);
    } catch {
      return this.fallbackRepo.getById(id);
    }
  }

  async getBySlug(slug: string): Promise<Player | null> {
    try {
      const record = await this.db.player.findUnique({
        where: { slug },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
            orderBy: { startYear: "asc" },
          },
        },
      });

      if (!record) return this.fallbackRepo.getBySlug(slug);
      return this.mapPrismaPlayer(record);
    } catch {
      return this.fallbackRepo.getBySlug(slug);
    }
  }

  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    try {
      const limit = Math.min(options.limit ?? 20, 50);
      const offset = options.offset ?? 0;
      const trimmed = query.trim();

      const baseWhere: Prisma.PlayerWhereInput = {};
      if (options.positionCategory) {
        baseWhere.positionCategory = options.positionCategory;
      }
      if (options.nationalityId) {
        baseWhere.nationalityId = options.nationalityId;
      }
      if (options.clubId) {
        baseWhere.playerClubs = {
          some: { clubId: options.clubId },
        };
      }
      if (options.isRetired !== undefined) {
        baseWhere.isRetired = options.isRetired;
      }

      if (!trimmed) {
        const records = await this.db.player.findMany({
          where: baseWhere,
          include: {
            nationality: true,
            playerClubs: {
              include: { club: true },
            },
          },
          take: limit,
          skip: offset,
          orderBy: { marketValueEur: "desc" },
        });

        const players = records.map((r) => this.mapPrismaPlayer(r));
        if (players.length === 0 && this.fallbackRepo) {
          return this.fallbackRepo.search(query, options);
        }

        return players.map((player) => ({
          player,
          matchRank: 4,
          relevanceScore: 0.5,
        }));
      }

      const searchVariants = Array.from(
        new Set([
          trimmed,
          normalizeSearchText(trimmed),
          trimmed.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
          trimmed
            .replace(/ç/gi, "c")
            .replace(/ğ/gi, "g")
            .replace(/ı/gi, "i")
            .replace(/İ/g, "i")
            .replace(/ö/gi, "o")
            .replace(/ş/gi, "s")
            .replace(/ü/gi, "u"),
        ].filter(Boolean))
      );

      // Tier 1 & 2: Prefix Matches across all search variants
      const prefixOR: Prisma.PlayerWhereInput[] = [];
      for (const v of searchVariants) {
        prefixOR.push(
          { displayName: { startsWith: v, mode: "insensitive" } },
          { lastName: { startsWith: v, mode: "insensitive" } },
          { knownAs: { startsWith: v, mode: "insensitive" } },
          { slug: { startsWith: v, mode: "insensitive" } },
          { slug: { contains: v, mode: "insensitive" } },
          { fullName: { startsWith: v, mode: "insensitive" } }
        );
      }

      const prefixWhere: Prisma.PlayerWhereInput = {
        ...baseWhere,
        OR: prefixOR,
      };

      // Tier 3: Token Prefix Matches (Word inside name starts with query, e.g. " Messi", " Ronaldo", " Pedersen")
      const tokenOR: Prisma.PlayerWhereInput[] = [];
      for (const v of searchVariants) {
        tokenOR.push(
          { displayName: { contains: ` ${v}`, mode: "insensitive" } },
          { fullName: { contains: ` ${v}`, mode: "insensitive" } },
          { displayName: { contains: `-${v}`, mode: "insensitive" } },
          { slug: { contains: `-${v}`, mode: "insensitive" } },
          { slug: { contains: v, mode: "insensitive" } }
        );
      }

      const tokenWhere: Prisma.PlayerWhereInput = {
        ...baseWhere,
        OR: tokenOR,
      };

      // Execute candidate queries with prioritization
      const [prefixRecords, tokenRecords] = await Promise.all([
        this.db.player.findMany({
          where: prefixWhere,
          include: {
            nationality: true,
            playerClubs: { include: { club: true } },
          },
          take: 80,
          orderBy: [{ marketValueEur: "desc" }, { displayName: "asc" }],
        }),
        this.db.player.findMany({
          where: tokenWhere,
          include: {
            nationality: true,
            playerClubs: { include: { club: true } },
          },
          take: 80,
          orderBy: [{ marketValueEur: "desc" }, { displayName: "asc" }],
        }),
      ]);

      // Combine and deduplicate candidates
      const candidateMap = new Map<string, PrismaPlayerWithRelations>();
      for (const r of prefixRecords) candidateMap.set(r.id, r);
      for (const r of tokenRecords) {
        if (!candidateMap.has(r.id)) candidateMap.set(r.id, r);
      }

      // If we still need more candidates and query is 3+ characters, fetch substring matches
      if (candidateMap.size < limit + offset + 20 && trimmed.length >= 3) {
        const subOR: Prisma.PlayerWhereInput[] = [];
        for (const v of searchVariants) {
          subOR.push(
            { displayName: { contains: v, mode: "insensitive" } },
            { fullName: { contains: v, mode: "insensitive" } },
            { slug: { contains: v, mode: "insensitive" } }
          );
        }

        const substringWhere: Prisma.PlayerWhereInput = {
          ...baseWhere,
          OR: subOR,
        };
        const subRecords = await this.db.player.findMany({
          where: substringWhere,
          include: {
            nationality: true,
            playerClubs: { include: { club: true } },
          },
          take: 60,
          orderBy: [{ marketValueEur: "desc" }, { displayName: "asc" }],
        });
        for (const r of subRecords) {
          if (!candidateMap.has(r.id)) candidateMap.set(r.id, r);
        }
      }

      const players = Array.from(candidateMap.values()).map((r) => this.mapPrismaPlayer(r));

      if (players.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.search(query, options);
      }

      const ranked: PlayerSearchResult[] = [];
      for (const player of players) {
        const match = calculatePlayerMatchRank(player, trimmed);
        if (match) {
          ranked.push({
            player,
            matchRank: match.rank,
            relevanceScore: match.score,
          });
        }
      }

      // Deterministic relevance sorting:
      // 1. matchRank asc (1 = exact, 2 = prefix, 3 = token prefix, 4 = substring)
      // 2. relevanceScore desc
      // 3. marketValueEur desc
      // 4. displayName asc
      ranked.sort((a, b) => {
        if (a.matchRank !== b.matchRank) {
          return a.matchRank - b.matchRank;
        }
        if (a.relevanceScore !== b.relevanceScore) {
          return b.relevanceScore - a.relevanceScore;
        }
        const mvA = a.player.marketValueEur ?? 0;
        const mvB = b.player.marketValueEur ?? 0;
        if (mvB !== mvA) {
          return mvB - mvA;
        }
        return a.player.displayName.localeCompare(b.player.displayName);
      });

      return ranked.slice(offset, offset + limit);
    } catch {
      return this.fallbackRepo.search(query, options);
    }
  }

  async getEligiblePlayers(filter: PlayerEligibilityFilter, limit: number = 20): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);
      const where: Prisma.PlayerWhereInput = {};

      if (filter.positionCategories && filter.positionCategories.length > 0) {
        where.positionCategory = { in: filter.positionCategories };
      }

      if (filter.nationalityIds && filter.nationalityIds.length > 0) {
        where.OR = [
          { nationalityId: { in: filter.nationalityIds } },
          { countryOfBirth: { in: filter.nationalityIds, mode: "insensitive" } },
        ];
      }

      if (filter.nationalityCodes && filter.nationalityCodes.length > 0) {
        where.nationality = {
          code: { in: filter.nationalityCodes },
        };
      }

      if (filter.clubIds && filter.clubIds.length > 0) {
        where.playerClubs = {
          some: {
            clubId: { in: filter.clubIds },
          },
        };
      }

      if (filter.trophiesWon && filter.trophiesWon.length > 0) {
        where.trophiesWon = {
          hasSome: filter.trophiesWon,
        };
      }

      const records = await this.db.player.findMany({
        where,
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        take: boundedLimit,
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getEligiblePlayers(filter, limit);
      }

      return records.map((r) => this.mapPrismaPlayer(r));
    } catch {
      return this.fallbackRepo.getEligiblePlayers(filter, limit);
    }
  }

  async getClubHistory(playerId: string): Promise<PlayerClubHistory[]> {
    const records = await this.db.playerClub.findMany({
      where: { playerId },
      include: { club: true },
      orderBy: { startYear: "asc" },
    });

    return records.map((pc) => ({
      id: pc.id,
      playerId: pc.playerId,
      clubId: pc.clubId,
      club: pc.club
        ? {
            id: pc.club.id,
            name: pc.club.name,
            shortName: pc.club.shortName,
            countryId: pc.club.countryId,
            logoUrl: pc.club.logoUrl,
            foundedYear: pc.club.foundedYear,
            stadium: pc.club.stadium,
            primaryColor: pc.club.primaryColor,
            createdAt: pc.club.createdAt,
            updatedAt: pc.club.updatedAt,
          }
        : undefined,
      startDate: pc.startDate,
      endDate: pc.endDate,
      startYear: pc.startYear,
      endYear: pc.endYear,
      shirtNumber: pc.shirtNumber,
      isCurrent: pc.isCurrent,
      createdAt: pc.createdAt,
      updatedAt: pc.updatedAt,
    }));
  }

  async getTransfers(playerId: string): Promise<Transfer[]> {
    const records = await this.db.transfer.findMany({
      where: { playerId },
      include: {
        fromClub: true,
        toClub: true,
      },
      orderBy: { transferYear: "desc" },
    });

    return records.map((r: PrismaTransfer & { fromClub?: PrismaClub | null; toClub?: PrismaClub | null }) => ({
      id: r.id,
      playerId: r.playerId,
      fromClubId: r.fromClubId,
      fromClub: r.fromClub
        ? {
            id: r.fromClub.id,
            name: r.fromClub.name,
            shortName: r.fromClub.shortName,
            countryId: r.fromClub.countryId,
            logoUrl: r.fromClub.logoUrl,
            createdAt: r.fromClub.createdAt,
            updatedAt: r.fromClub.updatedAt,
          }
        : null,
      toClubId: r.toClubId,
      toClub: r.toClub
        ? {
            id: r.toClub.id,
            name: r.toClub.name,
            shortName: r.toClub.shortName,
            countryId: r.toClub.countryId,
            logoUrl: r.toClub.logoUrl,
            createdAt: r.toClub.createdAt,
            updatedAt: r.toClub.updatedAt,
          }
        : undefined,
      transferDate: r.transferDate,
      transferYear: r.transferYear,
      fee: r.feeAmount != null ? { amount: r.feeAmount, currency: r.feeCurrency || "EUR" } : null,
      isLoan: r.isLoan,
      isFree: r.isFree,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  async getNationalTeamHistory(playerId: string): Promise<PlayerNationalTeamHistory[]> {
    const records = await this.db.playerNationalTeam.findMany({
      where: { playerId },
      include: { nationalTeam: true },
      orderBy: { startDate: "desc" },
    });

    return records.map(
      (r: PrismaPlayerNationalTeam & { nationalTeam?: PrismaNationalTeam | null }) => ({
        id: r.id,
        playerId: r.playerId,
        nationalTeamId: r.nationalTeamId,
        nationalTeam: r.nationalTeam
          ? {
              id: r.nationalTeam.id,
              countryId: r.nationalTeam.countryId,
              name: r.nationalTeam.name,
              shortName: r.nationalTeam.shortName,
              gender: r.nationalTeam.gender as "MALE" | "FEMALE",
              confederation: r.nationalTeam.confederation,
              continent: r.nationalTeam.continent,
              createdAt: r.nationalTeam.createdAt,
              updatedAt: r.nationalTeam.updatedAt,
            }
          : undefined,
        caps: r.caps,
        goals: r.goals,
        startDate: r.startDate,
        endDate: r.endDate,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })
    );
  }

  async getRandomPlayers(criteria: RandomPlayerCriteria = {}): Promise<Player[]> {
    try {
      const count = Math.min(criteria.count ?? 1, 50);
      const where: Prisma.PlayerWhereInput = {};

      if (criteria.positionCategory) {
        where.positionCategory = criteria.positionCategory;
      }
      if (criteria.nationalityId) {
        where.nationalityId = criteria.nationalityId;
      }
      if (criteria.clubId) {
        where.playerClubs = {
          some: { clubId: criteria.clubId },
        };
      }
      if (criteria.isRetired !== undefined) {
        where.isRetired = criteria.isRetired;
      }
      if (criteria.minMarketValueEur != null) {
        where.marketValueEur = { gte: criteria.minMarketValueEur };
      }

      const totalCount = await this.db.player.count({ where });
      if (totalCount === 0) return this.fallbackRepo.getRandomPlayers(criteria);

      if (totalCount <= count) {
        const records = await this.db.player.findMany({
          where,
          include: { nationality: true, playerClubs: { include: { club: true } } },
          take: count,
        });
        return this.randomSource.shuffle(records.map((r) => this.mapPrismaPlayer(r)));
      }

      // High performance offset-sampling strategy without ORDER BY RANDOM()
      const poolSize = Math.min(count * 5, totalCount);
      const maxSkip = Math.max(0, totalCount - poolSize);
      const randomSkip = this.randomSource.nextInt(0, maxSkip);

      const candidateRecords = await this.db.player.findMany({
        where,
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        skip: randomSkip,
        take: poolSize,
      });

      const mapped = candidateRecords.map((r) => this.mapPrismaPlayer(r));
      const shuffled = this.randomSource.shuffle(mapped);
      return shuffled.slice(0, count);
    } catch {
      return this.fallbackRepo.getRandomPlayers(criteria);
    }
  }

  async getPlayersPlayedForBothClubs(
    clubIdA: string,
    clubIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);
      const records = await this.db.player.findMany({
        where: {
          AND: [
            { playerClubs: { some: { clubId: clubIdA } } },
            { playerClubs: { some: { clubId: clubIdB } } },
          ],
        },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        take: boundedLimit,
        orderBy: { marketValueEur: "desc" },
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
      }

      return records.map((r) => this.mapPrismaPlayer(r));
    } catch {
      return this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
    }
  }

  async getPlayersByClub(clubId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);
      const records = await this.db.player.findMany({
        where: {
          playerClubs: { some: { clubId } },
        },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        take: boundedLimit,
        skip: offset,
        orderBy: { displayName: "asc" },
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByClub(clubId, limit, offset);
      }

      return records.map((r) => this.mapPrismaPlayer(r));
    } catch {
      return this.fallbackRepo.getPlayersByClub(clubId, limit, offset);
    }
  }

  async getPlayersByNationality(
    nationalityId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);
      const records = await this.db.player.findMany({
        where: { nationalityId },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        take: boundedLimit,
        skip: offset,
        orderBy: { marketValueEur: "desc" },
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByNationality(nationalityId, limit, offset);
      }

      return records.map((r) => this.mapPrismaPlayer(r));
    } catch {
      return this.fallbackRepo.getPlayersByNationality(nationalityId, limit, offset);
    }
  }

  async getPlayersByCountry(
    countryId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    return this.getPlayersByNationality(countryId, limit, offset);
  }

  async getPlayersByCompetition(
    competitionId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);
      const records = await this.db.player.findMany({
        where: {
          playerClubs: {
            some: {
              club: {
                domesticCompetitionId: competitionId,
              },
            },
          },
        },
        include: {
          nationality: true,
          playerClubs: {
            include: { club: true },
          },
        },
        take: boundedLimit,
        skip: offset,
        orderBy: { marketValueEur: "desc" },
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByCompetition(competitionId, limit, offset);
      }

      return records.map((r) => this.mapPrismaPlayer(r));
    } catch {
      return this.fallbackRepo.getPlayersByCompetition(competitionId, limit, offset);
    }
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const records = await this.db.player.findMany({
      take: boundedLimit,
      skip: offset,
      include: {
        nationality: true,
        playerClubs: {
          include: { club: true },
        },
      },
      orderBy: { displayName: "asc" },
    });

    return records.map((r) => this.mapPrismaPlayer(r));
  }

  async count(): Promise<number> {
    return this.db.player.count();
  }
}
