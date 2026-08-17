/**
 * Prisma National Team Repository Implementation
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type {
  Country as PrismaCountry,
  NationalTeam as PrismaNationalTeam,
  Player as PrismaPlayer,
  PlayerNationalTeam as PrismaPlayerNationalTeam,
  PrismaClient,
} from "@prisma/client";
import type { NationalTeam, PlayerNationalTeamHistory } from "../../domain/entities";
import type { INationalTeamRepository } from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";

type PrismaNationalTeamWithCountry = PrismaNationalTeam & { country?: PrismaCountry | null };

export class PrismaNationalTeamRepository implements INationalTeamRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private mapNationalTeam(r: PrismaNationalTeamWithCountry): NationalTeam {
    return {
      id: r.id,
      countryId: r.countryId,
      name: r.name,
      shortName: r.shortName,
      gender: r.gender as "MALE" | "FEMALE",
      confederation: r.confederation,
      continent: r.continent,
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

  async getById(id: string): Promise<NationalTeam | null> {
    const record = await this.db.nationalTeam.findUnique({
      where: { id },
      include: { country: true },
    });
    if (!record) return null;
    return this.mapNationalTeam(record);
  }

  async getByCountry(countryId: string): Promise<NationalTeam | null> {
    const record = await this.db.nationalTeam.findFirst({
      where: { countryId },
      include: { country: true },
    });
    if (!record) return null;
    return this.mapNationalTeam(record);
  }

  async getPlayers(nationalTeamId: string, limit: number = 50): Promise<PlayerNationalTeamHistory[]> {
    const boundedLimit = Math.min(limit, 100);
    const records = await this.db.playerNationalTeam.findMany({
      where: { nationalTeamId },
      include: {
        player: {
          include: { nationality: true },
        },
      },
      take: boundedLimit,
      orderBy: { caps: "desc" },
    });

    return records.map(
      (
        r: PrismaPlayerNationalTeam & {
          player?: (PrismaPlayer & { nationality?: PrismaCountry | null }) | null;
        }
      ) => ({
        id: r.id,
        playerId: r.playerId,
        nationalTeamId: r.nationalTeamId,
        caps: r.caps,
        goals: r.goals,
        startDate: r.startDate,
        endDate: r.endDate,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })
    );
  }

  async getAll(): Promise<NationalTeam[]> {
    const records = await this.db.nationalTeam.findMany({
      include: { country: true },
      orderBy: { name: "asc" },
    });
    return records.map((r) => this.mapNationalTeam(r));
  }

  async count(): Promise<number> {
    return this.db.nationalTeam.count();
  }
}
