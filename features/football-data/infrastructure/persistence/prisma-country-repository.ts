/**
 * Prisma Country Repository Implementation
 */

import type { Country as PrismaCountry, PrismaClient } from "@prisma/client";
import type { Country } from "../../domain/entities";
import type { ICountryRepository } from "../../domain/repository-contracts";

export class PrismaCountryRepository implements ICountryRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapCountry(r: PrismaCountry): Country {
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      flagEmoji: r.flagEmoji,
      flagUrl: r.flagUrl,
      continent: r.continent,
      subContinent: r.subContinent,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  async getById(id: string): Promise<Country | null> {
    const record = await this.db.country.findUnique({
      where: { id },
    });
    if (!record) return null;
    return this.mapCountry(record);
  }

  async getByCode(code: string): Promise<Country | null> {
    const record = await this.db.country.findUnique({
      where: { code: code.toUpperCase() },
    });
    if (!record) return null;
    return this.mapCountry(record);
  }

  async search(query: string, limit: number = 20): Promise<Country[]> {
    const boundedLimit = Math.min(limit, 100);
    const trimmed = query.trim();
    const records = await this.db.country.findMany({
      where: {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { code: { contains: trimmed, mode: "insensitive" } },
          { id: { contains: trimmed, mode: "insensitive" } },
        ],
      },
      take: boundedLimit,
      orderBy: { name: "asc" },
    });

    return records.map((r) => this.mapCountry(r));
  }

  async getAll(): Promise<Country[]> {
    const records = await this.db.country.findMany({
      orderBy: { name: "asc" },
    });
    return records.map((r) => this.mapCountry(r));
  }

  async count(): Promise<number> {
    return this.db.country.count();
  }
}

