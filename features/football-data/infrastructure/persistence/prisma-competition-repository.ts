/**
 * Prisma Competition Repository Implementation
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type { Competition as PrismaCompetition, Country as PrismaCountry, PrismaClient } from "@prisma/client";
import type { Competition } from "../../domain/entities";
import type { ICompetitionRepository } from "../../domain/repository-contracts";

type PrismaCompetitionWithCountry = PrismaCompetition & { country?: PrismaCountry | null };

export class PrismaCompetitionRepository implements ICompetitionRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapCompetition(r: PrismaCompetitionWithCountry): Competition {
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      subType: r.subType,
      type: r.type,
      countryId: r.countryId,
      countryName: r.countryName,
      domesticLeagueCode: r.domesticLeagueCode,
      confederation: r.confederation,
      isMajorNationalLeague: r.isMajorNationalLeague,
      url: r.url,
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
        : null,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  async getById(id: string): Promise<Competition | null> {
    const record = await this.db.competition.findUnique({
      where: { id },
      include: { country: true },
    });
    if (!record) return null;
    return this.mapCompetition(record);
  }

  async search(query: string, limit: number = 20): Promise<Competition[]> {
    const boundedLimit = Math.min(limit, 50);
    const trimmed = query.trim();
    const records = await this.db.competition.findMany({
      where: {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { code: { contains: trimmed, mode: "insensitive" } },
          { id: { contains: trimmed, mode: "insensitive" } },
          { countryName: { contains: trimmed, mode: "insensitive" } },
        ],
      },
      include: { country: true },
      take: boundedLimit,
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapCompetition(r));
  }

  async getByCountry(countryId: string): Promise<Competition[]> {
    const records = await this.db.competition.findMany({
      where: { countryId },
      include: { country: true },
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapCompetition(r));
  }

  async getMajorNationalLeagues(): Promise<Competition[]> {
    const records = await this.db.competition.findMany({
      where: { isMajorNationalLeague: true },
      include: { country: true },
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapCompetition(r));
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Competition[]> {
    const boundedLimit = Math.min(limit, 100);
    const records = await this.db.competition.findMany({
      take: boundedLimit,
      skip: offset,
      include: { country: true },
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapCompetition(r));
  }

  async count(): Promise<number> {
    return this.db.competition.count();
  }
}
