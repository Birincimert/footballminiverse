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

  private readonly searchCache = new Map<string, { timestamp: number; results: PlayerSearchResult[] }>();

  private getCacheKey(query: string, options: PlayerSearchOptions): string {
    return `${query.toLowerCase().trim()}_${options.positionCategory || ""}_${options.nationalityId || ""}_${options.clubId || ""}_${options.isRetired ?? ""}_${options.limit || 20}_${options.offset || 0}`;
  }

  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    const cacheKey = this.getCacheKey(query, options);
    const cached = this.searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 60000) {
      return cached.results;
    }

    try {
      const limit = Math.min(options.limit ?? 20, 50);
      const offset = options.offset ?? 0;
      const trimmed = query.trim();

      if (!trimmed) {
        const baseWhere: Prisma.PlayerWhereInput = {};
        if (options.positionCategory) baseWhere.positionCategory = options.positionCategory;
        if (options.nationalityId) baseWhere.nationalityId = options.nationalityId;
        if (options.clubId) baseWhere.playerClubs = { some: { clubId: options.clubId } };
        if (options.isRetired !== undefined) baseWhere.isRetired = options.isRetired;

        const records = await this.db.player.findMany({
          where: baseWhere,
          include: {
            nationality: true,
            playerClubs: { include: { club: true } },
          },
          take: limit,
          skip: offset,
          orderBy: { marketValueEur: "desc" },
        });

        const players = records.map((r) => this.mapPrismaPlayer(r));
        const res: PlayerSearchResult[] = players.map((player) => ({
          player,
          matchRank: 4,
          relevanceScore: 0.5,
        }));

        this.searchCache.set(cacheKey, { timestamp: Date.now(), results: res });
        return res;
      }

      const rawNorm = normalizeSearchText(trimmed);
      const slugNorm = rawNorm.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      const prefixPattern = `${rawNorm}%`;
      const slugPrefixPattern = `${slugNorm}%`;
      const wordPattern = `% ${rawNorm}%`;
      const slugWordPattern = `%-${slugNorm}%`;

      // Optimized SQL index scan utilizing text_pattern_ops indexes
      const sql = `
        SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
               p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
               p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
               p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
               p."createdAt", p."updatedAt",
               c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
        FROM players p
        LEFT JOIN countries c ON p."nationalityId" = c.id
        WHERE (
          LOWER(p.slug) LIKE $1
          OR LOWER(p."displayName") LIKE $2
          OR LOWER(p."lastName") LIKE $2
          OR LOWER(p."fullName") LIKE $2
          OR LOWER(p."displayName") LIKE $3
          OR LOWER(p.slug) LIKE $4
        )
        ${options.positionCategory ? `AND p."positionCategory" = '${options.positionCategory.replace(/'/g, "''")}'` : ""}
        ${options.nationalityId ? `AND p."nationalityId" = '${options.nationalityId.replace(/'/g, "''")}'` : ""}
        ${options.isRetired !== undefined ? `AND p."isRetired" = ${options.isRetired}` : ""}
        ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
        LIMIT $5;
      `;

      const candidateLimit = Math.min(Math.max((limit + offset) * 3, 30), 60);
      const rows = (await this.db.$queryRawUnsafe(
        sql,
        slugPrefixPattern,
        prefixPattern,
        wordPattern,
        slugWordPattern,
        candidateLimit
      )) as Array<{
        id: string;
        slug: string;
        firstName: string | null;
        lastName: string | null;
        fullName: string;
        displayName: string;
        knownAs: string | null;
        dateOfBirth: Date | null;
        countryOfBirth: string | null;
        cityOfBirth: string | null;
        nationalityId: string;
        heightCm: number | null;
        preferredFoot: string;
        positionCategory: string;
        specificPosition: string | null;
        avatarUrl: string | null;
        currentClubId: string | null;
        marketValueEur: number | null;
        highestMarketValueEur: number | null;
        isRetired: boolean;
        trophiesWon: string[] | null;
        createdAt: Date;
        updatedAt: Date;
        c_id: string | null;
        c_name: string | null;
        c_code: string | null;
        c_flagEmoji: string | null;
        c_continent: string | null;
      }>;

      const players: Player[] = rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        firstName: r.firstName,
        lastName: r.lastName,
        fullName: r.fullName,
        displayName: r.displayName,
        knownAs: r.knownAs,
        dateOfBirth: r.dateOfBirth,
        countryOfBirth: r.countryOfBirth,
        cityOfBirth: r.cityOfBirth,
        nationalityId: r.nationalityId,
        nationality: r.c_id
          ? {
              id: r.c_id,
              name: r.c_name || "Unknown Country",
              code: r.c_code || "XX",
              flagEmoji: r.c_flagEmoji || "🌐",
              continent: r.c_continent || undefined,
              createdAt: r.createdAt,
              updatedAt: r.updatedAt,
            }
          : undefined,
        heightCm: r.heightCm,
        preferredFoot: (r.preferredFoot || "Unknown") as PreferredFoot,
        positionCategory: (r.positionCategory || "Midfielder") as PositionCategory,
        specificPosition: r.specificPosition || r.positionCategory,
        avatarUrl: r.avatarUrl,
        currentClubId: r.currentClubId,
        marketValueEur: r.marketValueEur != null ? Number(r.marketValueEur) : null,
        highestMarketValueEur: r.highestMarketValueEur != null ? Number(r.highestMarketValueEur) : null,
        isRetired: Boolean(r.isRetired),
        trophiesWon: r.trophiesWon ?? [],
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));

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

      ranked.sort((a, b) => {
        if (a.matchRank !== b.matchRank) return a.matchRank - b.matchRank;
        if (a.relevanceScore !== b.relevanceScore) return b.relevanceScore - a.relevanceScore;
        const mvA = a.player.marketValueEur ?? 0;
        const mvB = b.player.marketValueEur ?? 0;
        if (mvB !== mvA) return mvB - mvA;
        return a.player.displayName.localeCompare(b.player.displayName);
      });

      const sliced = ranked.slice(offset, offset + limit);

      // Clean cache if too large
      if (this.searchCache.size > 500) {
        const oldestKey = this.searchCache.keys().next().value;
        if (oldestKey) this.searchCache.delete(oldestKey);
      }

      this.searchCache.set(cacheKey, { timestamp: Date.now(), results: sliced });
      return sliced;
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
        const normalizedIds = Array.from(
          new Set(
            filter.nationalityIds.flatMap((nid) => [
              nid,
              nid.toLowerCase(),
              nid.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
            ])
          )
        );
        where.OR = [
          { nationalityId: { in: normalizedIds } },
          { countryOfBirth: { in: filter.nationalityIds, mode: "insensitive" } },
          { nationality: { name: { in: filter.nationalityIds, mode: "insensitive" } } },
        ];
      }

      if (filter.nationalityCodes && filter.nationalityCodes.length > 0) {
        where.nationality = {
          code: { in: filter.nationalityCodes },
        };
      }

      if (filter.clubIds && filter.clubIds.length > 0) {
        const clubId = filter.clubIds[0];
        const natList = filter.nationalityIds?.length
          ? Array.from(
              new Set(
                filter.nationalityIds.flatMap((nid) => [
                  nid,
                  nid.toLowerCase(),
                  nid.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
                ])
              )
            )
          : null;

        const posList = filter.positionCategories?.length ? filter.positionCategories : null;
        const params: any[] = [clubId];
        let posClause = "";
        let natClause = "";

        if (posList) {
          params.push(posList);
          posClause = `AND p."positionCategory" = ANY($${params.length}::text[])`;
        }

        if (natList) {
          params.push(natList);
          natClause = `AND (p."nationalityId" = ANY($${params.length}::text[]) OR LOWER(c.name) = ANY($${params.length}::text[]))`;
        }

        params.push(boundedLimit);
        const limitClause = `LIMIT $${params.length}`;

        const sql = `
          SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM player_clubs pc
          JOIN players p ON pc."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE pc."clubId" = $1
          ${posClause}
          ${natClause}
          ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
          ${limitClause};
        `;

        const rows = (await this.db.$queryRawUnsafe(sql, ...params)) as any[];

        if (rows.length === 0 && this.fallbackRepo) {
          return this.fallbackRepo.getEligiblePlayers(filter, limit);
        }

        return rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          firstName: r.firstName,
          lastName: r.lastName,
          fullName: r.fullName,
          displayName: r.displayName,
          knownAs: r.knownAs,
          dateOfBirth: r.dateOfBirth,
          countryOfBirth: r.countryOfBirth,
          cityOfBirth: r.cityOfBirth,
          nationalityId: r.nationalityId,
          nationality: r.c_id
            ? {
                id: r.c_id,
                name: r.c_name || "Unknown Country",
                code: r.c_code || "XX",
                flagEmoji: r.c_flagEmoji || "🌐",
                continent: r.c_continent || undefined,
                createdAt: r.createdAt,
                updatedAt: r.updatedAt,
              }
            : undefined,
          heightCm: r.heightCm,
          preferredFoot: (r.preferredFoot || "Unknown") as PreferredFoot,
          positionCategory: (r.positionCategory || "Midfielder") as PositionCategory,
          specificPosition: r.specificPosition || r.positionCategory,
          avatarUrl: r.avatarUrl,
          currentClubId: r.currentClubId,
          marketValueEur: r.marketValueEur != null ? Number(r.marketValueEur) : null,
          highestMarketValueEur: r.highestMarketValueEur != null ? Number(r.highestMarketValueEur) : null,
          isRetired: Boolean(r.isRetired),
          trophiesWon: r.trophiesWon ?? [],
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        }));
      }

      return this.fallbackRepo.getEligiblePlayers(filter, limit);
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
      const sql = `
        SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
               p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
               p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
               p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
               p."createdAt", p."updatedAt",
               c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
        FROM player_clubs pc1
        JOIN player_clubs pc2 ON pc1."playerId" = pc2."playerId" AND pc2."clubId" = $2
        JOIN players p ON pc1."playerId" = p.id
        LEFT JOIN countries c ON p."nationalityId" = c.id
        WHERE pc1."clubId" = $1
        ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
        LIMIT $3;
      `;

      const rows = (await this.db.$queryRawUnsafe(sql, clubIdA, clubIdB, boundedLimit)) as any[];

      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
      }

      return rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        firstName: r.firstName,
        lastName: r.lastName,
        fullName: r.fullName,
        displayName: r.displayName,
        knownAs: r.knownAs,
        dateOfBirth: r.dateOfBirth,
        countryOfBirth: r.countryOfBirth,
        cityOfBirth: r.cityOfBirth,
        nationalityId: r.nationalityId,
        nationality: r.c_id
          ? {
              id: r.c_id,
              name: r.c_name || "Unknown Country",
              code: r.c_code || "XX",
              flagEmoji: r.c_flagEmoji || "🌐",
              continent: r.c_continent || undefined,
              createdAt: r.createdAt,
              updatedAt: r.updatedAt,
            }
          : undefined,
        heightCm: r.heightCm,
        preferredFoot: (r.preferredFoot || "Unknown") as PreferredFoot,
        positionCategory: (r.positionCategory || "Midfielder") as PositionCategory,
        specificPosition: r.specificPosition || r.positionCategory,
        avatarUrl: r.avatarUrl,
        currentClubId: r.currentClubId,
        marketValueEur: r.marketValueEur != null ? Number(r.marketValueEur) : null,
        highestMarketValueEur: r.highestMarketValueEur != null ? Number(r.highestMarketValueEur) : null,
        isRetired: Boolean(r.isRetired),
        trophiesWon: r.trophiesWon ?? [],
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
    } catch {
      return this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
    }
  }

  async getPlayersByClubAndCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    try {
      const boundedLimit = Math.min(limit, 50);

      // Check if club is already in this domestic competition
      const club = await this.db.club.findUnique({
        where: { id: clubId },
        select: { domesticCompetitionId: true },
      });

      let sql = "";
      let params: any[] = [];

      if (club?.domesticCompetitionId === competitionId) {
        sql = `
          SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM player_clubs pc
          JOIN players p ON pc."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE pc."clubId" = $1
          ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
          LIMIT $2;
        `;
        params = [clubId, boundedLimit];
      } else {
        sql = `
          SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM player_clubs pc1
          JOIN player_clubs pc2 ON pc1."playerId" = pc2."playerId"
          JOIN clubs c2 ON pc2."clubId" = c2.id AND c2."domesticCompetitionId" = $2
          JOIN players p ON pc1."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE pc1."clubId" = $1
          ORDER BY p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
          LIMIT $3;
        `;
        params = [clubId, competitionId, boundedLimit];
      }

      const rows = (await this.db.$queryRawUnsafe(sql, ...params)) as any[];

      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit);
      }

      return rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        firstName: r.firstName,
        lastName: r.lastName,
        fullName: r.fullName,
        displayName: r.displayName,
        knownAs: r.knownAs,
        dateOfBirth: r.dateOfBirth,
        countryOfBirth: r.countryOfBirth,
        cityOfBirth: r.cityOfBirth,
        nationalityId: r.nationalityId,
        nationality: r.c_id
          ? {
              id: r.c_id,
              name: r.c_name || "Unknown Country",
              code: r.c_code || "XX",
              flagEmoji: r.c_flagEmoji || "🌐",
              continent: r.c_continent || undefined,
              createdAt: r.createdAt,
              updatedAt: r.updatedAt,
            }
          : undefined,
        heightCm: r.heightCm,
        preferredFoot: (r.preferredFoot || "Unknown") as PreferredFoot,
        positionCategory: (r.positionCategory || "Midfielder") as PositionCategory,
        specificPosition: r.specificPosition || r.positionCategory,
        avatarUrl: r.avatarUrl,
        currentClubId: r.currentClubId,
        marketValueEur: r.marketValueEur != null ? Number(r.marketValueEur) : null,
        highestMarketValueEur: r.highestMarketValueEur != null ? Number(r.highestMarketValueEur) : null,
        isRetired: Boolean(r.isRetired),
        trophiesWon: r.trophiesWon ?? [],
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
    } catch {
      return this.fallbackRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit);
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
