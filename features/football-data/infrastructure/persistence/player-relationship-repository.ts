/**
 * Specialized Player Relationship Repository
 * Handles graph relationships: career history, club intersections, transfers, national teams,
 * and multi-criteria eligibility queries.
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import {
  Prisma,
  type PrismaClient,
  type Club as PrismaClub,
  type NationalTeam as PrismaNationalTeam,
  type PlayerNationalTeam as PrismaPlayerNationalTeam,
  type Transfer as PrismaTransfer,
} from "@prisma/client";
import type {
  Player,
  PlayerClubHistory,
  PlayerHonor,
  PlayerNationalTeamHistory,
  Transfer,
} from "../../domain/entities";
import type {
  IPlayerRepository,
  PlayerEligibilityFilter,
} from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";
import { mapPrismaPlayerRecord } from "./player-query-repository";

interface RawPlayerRow {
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
  preferredFoot: string | null;
  positionCategory: string | null;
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

export class PlayerRelationshipRepository {
  constructor(
    private readonly db: PrismaClient,
    private readonly fallbackRepo?: IPlayerRepository
  ) {}

  async getEligiblePlayers(filter: PlayerEligibilityFilter, limit: number = 20): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getEligiblePlayers(filter, limit) : [];
    }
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
        const conditions: Prisma.Sql[] = [Prisma.sql`pc."clubId" = ${clubId}`];

        if (posList && posList.length > 0) {
          conditions.push(Prisma.sql`p."positionCategory" = ANY(${posList}::text[])`);
        }

        if (natList && natList.length > 0) {
          conditions.push(
            Prisma.sql`(p."nationalityId" = ANY(${natList}::text[]) OR LOWER(c.name) = ANY(${natList}::text[]))`
          );
        }

        const eligibleSql = Prisma.sql`
          SELECT sub.* FROM (
            SELECT DISTINCT ON (p.id)
                   p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                   p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                   p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                   p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                   p."createdAt", p."updatedAt",
                   c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
            FROM player_clubs pc
            JOIN players p ON pc."playerId" = p.id
            LEFT JOIN countries c ON p."nationalityId" = c.id
            WHERE ${Prisma.join(conditions, " AND ")}
            ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
          ) sub
          ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
          LIMIT ${boundedLimit};
        `;

        const rows = (await this.db.$queryRaw(eligibleSql)) as RawPlayerRow[];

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

      return this.fallbackRepo ? this.fallbackRepo.getEligiblePlayers(filter, limit) : [];
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getEligiblePlayers(filter, limit) : [];
    }
  }

  async getClubHistory(playerId: string): Promise<PlayerClubHistory[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getClubHistory(playerId) : [];
    }
    try {
      const records = await this.db.playerClub.findMany({
        where: { playerId },
        include: { club: true },
        orderBy: { startYear: "asc" },
      });

      if (records.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getClubHistory(playerId);
      }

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
              domesticCompetitionId: pc.club.domesticCompetitionId,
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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getClubHistory(playerId) : [];
    }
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
            domesticCompetitionId: r.fromClub.domesticCompetitionId,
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
            domesticCompetitionId: r.toClub.domesticCompetitionId,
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

  async getPlayersPlayedForBothClubs(
    clubIdA: string,
    clubIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM player_clubs pc1
          JOIN player_clubs pc2 ON pc1."playerId" = pc2."playerId" AND pc2."clubId" = ${clubIdB}
          JOIN players p ON pc1."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE pc1."clubId" = ${clubIdA}
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];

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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit) : [];
    }
  }

  async getPlayersByClubAndCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const isContinental = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionId);
      const compCodes =
        competitionId === "CL"
          ? ["CL", "CLQ"]
          : competitionId === "EL"
          ? ["EL", "ELQ"]
          : competitionId === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionId];

      // Check if club is already in this domestic competition
      const club = await this.db.club.findUnique({
        where: { id: clubId },
        select: { domesticCompetitionId: true },
      });

      let querySql: Prisma.Sql;

      if (club?.domesticCompetitionId === competitionId) {
        querySql = Prisma.sql`
          SELECT sub.* FROM (
            SELECT DISTINCT ON (p.id)
                   p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                   p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                   p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                   p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                   p."createdAt", p."updatedAt",
                   c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
            FROM player_clubs pc
            JOIN players p ON pc."playerId" = p.id
            LEFT JOIN countries c ON p."nationalityId" = c.id
            WHERE pc."clubId" = ${clubId}
            ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
          ) sub
          ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
          LIMIT ${boundedLimit};
        `;
      } else {
        const compCondition = isContinental
          ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a WHERE a."playerId" = p.id AND a."competitionId" = ANY(${compCodes}::text[]))`
          : Prisma.sql`EXISTS (
              SELECT 1 FROM player_clubs pc2
              JOIN clubs c2 ON pc2."clubId" = c2.id
              WHERE pc2."playerId" = p.id AND c2."domesticCompetitionId" = ${competitionId}
            )`;

        querySql = Prisma.sql`
          SELECT sub.* FROM (
            SELECT DISTINCT ON (p.id)
                   p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                   p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                   p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                   p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                   p."createdAt", p."updatedAt",
                   c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
            FROM player_clubs pc1
            JOIN players p ON pc1."playerId" = p.id
            LEFT JOIN countries c ON p."nationalityId" = c.id
            WHERE pc1."clubId" = ${clubId}
              AND ${compCondition}
            ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
          ) sub
          ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
          LIMIT ${boundedLimit};
        `;
      }

      const rows = (await this.db.$queryRaw(querySql)) as RawPlayerRow[];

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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit) : [];
    }
  }

  async getPlayersByClub(clubId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClub(clubId, limit, offset) : [];
    }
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

      return records.map((r) => mapPrismaPlayerRecord(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClub(clubId, limit, offset) : [];
    }
  }

  async getPlayersByNationality(
    nationalityId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationality(nationalityId, limit, offset) : [];
    }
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

      return records.map((r) => mapPrismaPlayerRecord(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationality(nationalityId, limit, offset) : [];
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
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByCompetition(competitionId, limit, offset) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const isContinental = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionId);
      const compCodes =
        competitionId === "CL"
          ? ["CL", "CLQ"]
          : competitionId === "EL"
          ? ["EL", "ELQ"]
          : competitionId === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionId];

      const compCondition = isContinental
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a WHERE a."playerId" = p.id AND a."competitionId" = ANY(${compCodes}::text[]))`
        : Prisma.sql`cl."domesticCompetitionId" = ${competitionId}`;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_clubs pc ON pc."playerId" = p.id
          JOIN clubs cl ON pc."clubId" = cl.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE ${compCondition}
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit} OFFSET ${offset};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];

      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByCompetition(competitionId, limit, offset);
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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByCompetition(competitionId, limit, offset) : [];
    }
  }

  async getPlayersByNationalityAndCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationalityAndCompetition(nationalityId, competitionId, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const normalizedNat = nationalityId.toLowerCase();
      const isContinental = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionId);
      const compCodes =
        competitionId === "CL"
          ? ["CL", "CLQ"]
          : competitionId === "EL"
          ? ["EL", "ELQ"]
          : competitionId === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionId];

      const compCondition = isContinental
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a WHERE a."playerId" = p.id AND a."competitionId" = ANY(${compCodes}::text[]))`
        : Prisma.sql`cl."domesticCompetitionId" = ${competitionId}`;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_clubs pc ON pc."playerId" = p.id
          JOIN clubs cl ON pc."clubId" = cl.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE (p."nationalityId" = ${normalizedNat} OR LOWER(c.name) = ${normalizedNat} OR LOWER(c.code) = ${normalizedNat})
            AND ${compCondition}
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];

      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByNationalityAndCompetition(nationalityId, competitionId, limit);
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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationalityAndCompetition(nationalityId, competitionId, limit) : [];
    }
  }

  async getPlayersByBothCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByBothCompetitions(competitionIdA, competitionIdB, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const isContinentalA = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionIdA);
      const isContinentalB = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionIdB);

      const compCodesA =
        competitionIdA === "CL"
          ? ["CL", "CLQ"]
          : competitionIdA === "EL"
          ? ["EL", "ELQ"]
          : competitionIdA === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionIdA];

      const compCodesB =
        competitionIdB === "CL"
          ? ["CL", "CLQ"]
          : competitionIdB === "EL"
          ? ["EL", "ELQ"]
          : competitionIdB === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionIdB];

      const filterA = isContinentalA
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a1 WHERE a1."playerId" = p.id AND a1."competitionId" = ANY(${compCodesA}::text[]))`
        : Prisma.sql`EXISTS (SELECT 1 FROM player_clubs pc1 JOIN clubs cl1 ON pc1."clubId" = cl1.id WHERE pc1."playerId" = p.id AND cl1."domesticCompetitionId" = ${competitionIdA})`;

      const filterB = isContinentalB
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a2 WHERE a2."playerId" = p.id AND a2."competitionId" = ANY(${compCodesB}::text[]))`
        : Prisma.sql`EXISTS (SELECT 1 FROM player_clubs pc2 JOIN clubs cl2 ON pc2."clubId" = cl2.id WHERE pc2."playerId" = p.id AND cl2."domesticCompetitionId" = ${competitionIdB})`;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE ${filterA} AND ${filterB}
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];

      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByBothCompetitions(competitionIdA, competitionIdB, limit);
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
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByBothCompetitions(competitionIdA, competitionIdB, limit) : [];
    }
  }

  async hasPlayedInCompetition(playerId: string, competitionId: string): Promise<boolean> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.hasPlayedInCompetition(playerId, competitionId) : false;
    }
    try {
      const isContinental = ["CL", "EL", "UCOL", "CLQ", "ELQ", "ECLQ"].includes(competitionId);
      const compCodes =
        competitionId === "CL"
          ? ["CL", "CLQ"]
          : competitionId === "EL"
          ? ["EL", "ELQ"]
          : competitionId === "UCOL"
          ? ["UCOL", "ECLQ"]
          : [competitionId];

      const compFilter = isContinental
        ? Prisma.sql`EXISTS (SELECT 1 FROM appearances a WHERE a."playerId" = p.id AND a."competitionId" = ANY(${compCodes}::text[]))`
        : Prisma.sql`EXISTS (SELECT 1 FROM player_clubs pc JOIN clubs cl ON pc."clubId" = cl.id WHERE pc."playerId" = p.id AND cl."domesticCompetitionId" = ${competitionId})`;

      const sql = Prisma.sql`
        SELECT 1 as matched
        FROM players p
        WHERE p.id = ${playerId}
          AND ${compFilter}
        LIMIT 1;
      `;

      const rows = (await this.db.$queryRaw(sql)) as Array<{ matched: number }>;
      return rows.length > 0;
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.hasPlayedInCompetition(playerId, competitionId) : false;
    }
  }

  async getPlayerHonors(playerId: string): Promise<PlayerHonor[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayerHonors(playerId) : [];
    }
    try {
      const records = await this.db.playerHonor.findMany({
        where: { playerId },
        include: {
          competition: true,
          club: true,
        },
        orderBy: { season: "desc" },
      });

      return records.map((r) => ({
        id: r.id,
        playerId: r.playerId,
        competitionId: r.competitionId,
        season: r.season,
        clubId: r.clubId,
        nationalTeamId: r.nationalTeamId,
        honorType: r.honorType,
        source: r.source,
        competition: r.competition
          ? {
              id: r.competition.id,
              name: r.competition.name,
              code: r.competition.code,
              subType: r.competition.subType,
              type: r.competition.type,
              countryId: r.competition.countryId,
              countryName: r.competition.countryName,
              domesticLeagueCode: r.competition.domesticLeagueCode,
              confederation: r.competition.confederation,
              isMajorNationalLeague: r.competition.isMajorNationalLeague,
              url: r.competition.url,
              createdAt: r.competition.createdAt,
              updatedAt: r.competition.updatedAt,
            }
          : undefined,
        club: r.club
          ? {
              id: r.club.id,
              name: r.club.name,
              shortName: r.club.shortName,
              countryId: r.club.countryId,
              domesticCompetitionId: r.club.domesticCompetitionId,
              logoUrl: r.club.logoUrl,
              foundedYear: r.club.foundedYear,
              stadium: r.club.stadium,
              stadiumSeats: r.club.stadiumSeats,
              totalMarketValue: r.club.totalMarketValue,
              squadSize: r.club.squadSize,
              primaryColor: r.club.primaryColor,
              isStub: r.club.isStub,
              createdAt: r.club.createdAt,
              updatedAt: r.club.updatedAt,
            }
          : undefined,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayerHonors(playerId) : [];
    }
  }

  async hasPlayerWonCompetition(playerId: string, competitionId: string): Promise<boolean> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.hasPlayerWonCompetition(playerId, competitionId) : false;
    }
    try {
      const normalizedComp =
        competitionId === "CLQ" ? "CL" :
        competitionId === "ELQ" ? "EL" :
        competitionId === "ECLQ" ? "UCOL" :
        competitionId;

      const record = await this.db.playerHonor.findFirst({
        where: {
          playerId,
          competitionId: normalizedComp,
          honorType: "WINNER",
        },
        select: { id: true },
      });
      return record != null;
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.hasPlayerWonCompetition(playerId, competitionId) : false;
    }
  }

  async getPlayersWhoWonCompetition(competitionId: string, limit: number = 20): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersWhoWonCompetition(competitionId, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const normalizedComp =
        competitionId === "CLQ" ? "CL" :
        competitionId === "ELQ" ? "EL" :
        competitionId === "ECLQ" ? "UCOL" :
        competitionId;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_honors ph ON ph."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE ph."competitionId" = ${normalizedComp}
            AND ph."honorType" = 'WINNER'
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];
      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersWhoWonCompetition(competitionId, limit);
      }
      return rows.map((r) => this.mapRawRowToPlayer(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersWhoWonCompetition(competitionId, limit) : [];
    }
  }

  async getPlayersByClubAndWonCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClubAndWonCompetition(clubId, competitionId, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const normalizedComp =
        competitionId === "CLQ" ? "CL" :
        competitionId === "ELQ" ? "EL" :
        competitionId === "ECLQ" ? "UCOL" :
        competitionId;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_clubs pc ON pc."playerId" = p.id
          JOIN player_honors ph ON ph."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE pc."clubId" = ${clubId}
            AND ph."competitionId" = ${normalizedComp}
            AND ph."honorType" = 'WINNER'
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];
      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByClubAndWonCompetition(clubId, competitionId, limit);
      }
      return rows.map((r) => this.mapRawRowToPlayer(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByClubAndWonCompetition(clubId, competitionId, limit) : [];
    }
  }

  async getPlayersByNationalityAndWonCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationalityAndWonCompetition(nationalityId, competitionId, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const normalizedNat = nationalityId.toLowerCase();
      const normalizedComp =
        competitionId === "CLQ" ? "CL" :
        competitionId === "ELQ" ? "EL" :
        competitionId === "ECLQ" ? "UCOL" :
        competitionId;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_honors ph ON ph."playerId" = p.id
          LEFT JOIN countries c ON p."nationalityId" = c.id
          WHERE (p."nationalityId" = ${normalizedNat} OR LOWER(c.name) = ${normalizedNat} OR LOWER(c.code) = ${normalizedNat})
            AND ph."competitionId" = ${normalizedComp}
            AND ph."honorType" = 'WINNER'
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];
      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByNationalityAndWonCompetition(nationalityId, competitionId, limit);
      }
      return rows.map((r) => this.mapRawRowToPlayer(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByNationalityAndWonCompetition(nationalityId, competitionId, limit) : [];
    }
  }

  async getPlayersByBothWonCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByBothWonCompetitions(competitionIdA, competitionIdB, limit) : [];
    }
    try {
      const boundedLimit = Math.min(limit, 50);
      const normalizedCompA =
        competitionIdA === "CLQ" ? "CL" :
        competitionIdA === "ELQ" ? "EL" :
        competitionIdA === "ECLQ" ? "UCOL" :
        competitionIdA;
      const normalizedCompB =
        competitionIdB === "CLQ" ? "CL" :
        competitionIdB === "ELQ" ? "EL" :
        competitionIdB === "ECLQ" ? "UCOL" :
        competitionIdB;

      const sql = Prisma.sql`
        SELECT sub.* FROM (
          SELECT DISTINCT ON (p.id)
                 p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
                 p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
                 p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
                 p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
                 p."createdAt", p."updatedAt",
                 c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent"
          FROM players p
          JOIN player_honors phA ON phA."playerId" = p.id AND phA."competitionId" = ${normalizedCompA} AND phA."honorType" = 'WINNER'
          JOIN player_honors phB ON phB."playerId" = p.id AND phB."competitionId" = ${normalizedCompB} AND phB."honorType" = 'WINNER'
          LEFT JOIN countries c ON p."nationalityId" = c.id
          ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
        ) sub
        ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
        LIMIT ${boundedLimit};
      `;

      const rows = (await this.db.$queryRaw(sql)) as RawPlayerRow[];
      if (rows.length === 0 && this.fallbackRepo) {
        return this.fallbackRepo.getPlayersByBothWonCompetitions(competitionIdA, competitionIdB, limit);
      }
      return rows.map((r) => this.mapRawRowToPlayer(r));
    } catch (err) {
      recordDbFailure(err);
      return this.fallbackRepo ? this.fallbackRepo.getPlayersByBothWonCompetitions(competitionIdA, competitionIdB, limit) : [];
    }
  }

  private mapRawRowToPlayer(r: RawPlayerRow): Player {
    return {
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
    };
  }
}
