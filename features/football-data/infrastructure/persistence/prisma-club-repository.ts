/**
 * Prisma Club Repository Implementation
 */

import type { Club as PrismaClub, Country as PrismaCountry, PrismaClient } from "@prisma/client";
import type { Club } from "../../domain/entities";
import type { IClubRepository } from "../../domain/repository-contracts";
import type { RandomSource } from "../../domain/random-source";
import { defaultRandomSource } from "../../domain/random-source";

type PrismaClubWithCountry = PrismaClub & { country?: PrismaCountry | null };

export class PrismaClubRepository implements IClubRepository {
  private readonly db: PrismaClient;
  private readonly randomSource: RandomSource;

  constructor(db: PrismaClient, randomSource: RandomSource = defaultRandomSource) {
    this.db = db;
    this.randomSource = randomSource;
  }

  private mapClub(r: PrismaClubWithCountry): Club {
    return {
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      countryId: r.countryId,
      domesticCompetitionId: r.domesticCompetitionId,
      logoUrl: r.logoUrl,
      foundedYear: r.foundedYear,
      stadium: r.stadium,
      stadiumSeats: r.stadiumSeats,
      totalMarketValue: r.totalMarketValue,
      squadSize: r.squadSize,
      primaryColor: r.primaryColor,
      isStub: r.isStub,
      country: r.country
        ? {
            id: r.country.id,
            name: r.country.name,
            code: r.country.code,
            flagEmoji: r.country.flagEmoji,
            flagUrl: r.country.flagUrl,
            continent: r.country.continent,
            subContinent: r.country.subContinent,
            createdAt: r.country.createdAt,
            updatedAt: r.country.updatedAt,
          }
        : undefined,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  async getById(id: string): Promise<Club | null> {
    const record = await this.db.club.findUnique({
      where: { id },
      include: { country: true },
    });
    if (!record) return null;
    return this.mapClub(record);
  }

  async search(query: string, limit: number = 20): Promise<Club[]> {
    const boundedLimit = Math.min(limit, 50);
    const trimmed = query.trim().toLowerCase();
    const records = await this.db.club.findMany({
      where: {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { shortName: { contains: trimmed, mode: "insensitive" } },
          { id: { contains: trimmed, mode: "insensitive" } },
        ],
      },
      include: { country: true },
      take: boundedLimit,
      orderBy: { totalMarketValue: "desc" },
    });

    return records.map((r) => this.mapClub(r));
  }

  async getByCountry(countryId: string, limit: number = 50): Promise<Club[]> {
    const boundedLimit = Math.min(limit, 100);
    const records = await this.db.club.findMany({
      where: { countryId },
      include: { country: true },
      take: boundedLimit,
      orderBy: { totalMarketValue: "desc" },
    });

    return records.map((r) => this.mapClub(r));
  }

  async getByCompetition(competitionId: string): Promise<Club[]> {
    const records = await this.db.club.findMany({
      where: { domesticCompetitionId: competitionId },
      include: { country: true },
      orderBy: { totalMarketValue: "desc" },
    });

    return records.map((r) => this.mapClub(r));
  }

  async getRandomClubs(count: number = 1, countryId?: string): Promise<Club[]> {
    const boundedCount = Math.min(count, 50);
    const where = countryId ? { countryId, isStub: false } : { isStub: false };

    const totalCount = await this.db.club.count({ where });
    if (totalCount === 0) return [];

    if (totalCount <= boundedCount) {
      const records = await this.db.club.findMany({
        where,
        include: { country: true },
        take: boundedCount,
      });
      return this.randomSource.shuffle(records.map((r) => this.mapClub(r)));
    }

    const poolSize = Math.min(boundedCount * 5, totalCount);
    const maxSkip = Math.max(0, totalCount - poolSize);
    const randomSkip = this.randomSource.nextInt(0, maxSkip);

    const candidates = await this.db.club.findMany({
      where,
      include: { country: true },
      skip: randomSkip,
      take: poolSize,
    });

    const mapped = candidates.map((r) => this.mapClub(r));
    return this.randomSource.shuffle(mapped).slice(0, boundedCount);
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Club[]> {
    const boundedLimit = Math.min(limit, 100);
    const records = await this.db.club.findMany({
      take: boundedLimit,
      skip: offset,
      include: { country: true },
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapClub(r));
  }

  async count(): Promise<number> {
    return this.db.club.count();
  }
}

