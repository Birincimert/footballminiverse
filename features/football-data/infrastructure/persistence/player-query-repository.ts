/**
 * Specialized Player Query Repository
 * Handles direct entity lookups, primary key / slug resolution, pagination, and random sampling.
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type {
  PrismaClient,
  Player as PrismaPlayer,
  Country as PrismaCountry,
  PlayerClub as PrismaPlayerClub,
  Club as PrismaClub,
  Prisma,
} from "@prisma/client";
import type { Player } from "../../domain/entities";
import type {
  IPlayerRepository,
  RandomPlayerCriteria,
} from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";
import type { RandomSource } from "../../domain/random-source";
import { defaultRandomSource } from "../../domain/random-source";

export type PrismaPlayerWithRelations = PrismaPlayer & {
  nationality?: PrismaCountry | null;
  playerClubs?: Array<PrismaPlayerClub & { club?: PrismaClub | null }>;
};

export function mapPrismaPlayerRecord(record: PrismaPlayerWithRelations): Player {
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

const globalCircuit = globalThis as unknown as {
  dbUnreachableUntilMs?: number;
};

function isDbCircuitOpen(): boolean {
  return Date.now() < (globalCircuit.dbUnreachableUntilMs ?? 0);
}

function recordDbFailure(err: unknown): void {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (
    msg.includes("timeout exceeded when trying to connect") ||
    msg.includes("connection terminated due to connection timeout") ||
    msg.includes("timeout expired") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("ehostunreach") ||
    msg.includes("enotfound") ||
    msg.includes("can't reach database server")
  ) {
    globalCircuit.dbUnreachableUntilMs = Date.now() + 15_000;
  }
}

export class PlayerQueryRepository {
  constructor(
    private readonly db: PrismaClient,
    private readonly randomSource: RandomSource = defaultRandomSource,
    private readonly fallbackRepo?: IPlayerRepository
  ) {}

  async getById(id: string): Promise<Player | null> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getById(id) : null;
    }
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

      if (!record) return this.fallbackRepo ? this.fallbackRepo.getById(id) : null;
      return mapPrismaPlayerRecord(record);
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getById(id) : null;
    }
  }

  async getBySlug(slug: string): Promise<Player | null> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getBySlug(slug) : null;
    }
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

      if (!record) return this.fallbackRepo ? this.fallbackRepo.getBySlug(slug) : null;
      return mapPrismaPlayerRecord(record);
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getBySlug(slug) : null;
    }
  }

  async getRandomPlayers(criteria: RandomPlayerCriteria = {}): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getRandomPlayers(criteria) : [];
    }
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
      if (totalCount === 0) return this.fallbackRepo ? this.fallbackRepo.getRandomPlayers(criteria) : [];

      if (totalCount <= count) {
        const records = await this.db.player.findMany({
          where,
          include: { nationality: true, playerClubs: { include: { club: true } } },
          take: count,
        });
        return this.randomSource.shuffle(records.map((r) => mapPrismaPlayerRecord(r)));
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

      const mapped = candidateRecords.map((r) => mapPrismaPlayerRecord(r));
      const shuffled = this.randomSource.shuffle(mapped);
      return shuffled.slice(0, count);
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getRandomPlayers(criteria) : [];
    }
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 500);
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

    return records.map((r) => mapPrismaPlayerRecord(r));
  }

  async count(): Promise<number> {
    return this.db.player.count();
  }
}
