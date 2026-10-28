/**
 * Specialized Player Search Repository
 * Handles parameterized SQL search ranking, token prefix matching, diacritics, and search caching.
 * Following docs/handbook/04_ARCHITECTURE.md and 09_FOOTBALL_DOMAIN.md
 */

import { Prisma, type PrismaClient } from "@prisma/client";
import type { Player } from "../../domain/entities";
import type {
  IPlayerRepository,
  PlayerSearchOptions,
  PlayerSearchResult,
} from "../../domain/repository-contracts";
import type { PositionCategory, PreferredFoot } from "../../domain/value-objects";
import { calculatePlayerMatchRank, normalizeSearchText } from "../search/text-normalizer";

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

export class PlayerSearchRepository {
  private readonly searchCache = new Map<string, { timestamp: number; results: PlayerSearchResult[] }>();

  constructor(
    private readonly db: PrismaClient,
    private readonly fallbackRepo?: IPlayerRepository
  ) {}

  private getCacheKey(query: string, options: PlayerSearchOptions): string {
    return `${query.toLowerCase().trim()}_${options.positionCategory || ""}_${options.nationalityId || ""}_${options.clubId || ""}_${options.isRetired ?? ""}_${options.limit || 20}_${options.offset || 0}`;
  }

  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    const cacheKey = this.getCacheKey(query, options);
    const cached = this.searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 60000) {
      return cached.results;
    }

    if (isDbCircuitOpen()) {
      return this.fallbackRepo ? this.fallbackRepo.search(query, options) : [];
    }

    try {
      const limit = Math.min(options.limit ?? 20, 50);
      const offset = options.offset ?? 0;
      const trimmed = query.trim();

      // Empty query fallback
      if (!trimmed) {
        const records = await this.db.player.findMany({
          take: limit,
          skip: offset,
          orderBy: { marketValueEur: "desc" },
          include: {
            nationality: true,
            playerClubs: {
              include: { club: true },
              where: { isCurrent: true },
            },
          },
        });

        const res = records.map((r) => ({
          player: {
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
            nationality: r.nationality
              ? {
                  id: r.nationality.id,
                  name: r.nationality.name,
                  code: r.nationality.code,
                  flagEmoji: r.nationality.flagEmoji,
                  flagUrl: r.nationality.flagUrl,
                  continent: r.nationality.continent,
                  subContinent: r.nationality.subContinent,
                  createdAt: r.nationality.createdAt,
                  updatedAt: r.nationality.updatedAt,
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
          },
          matchRank: 1 as const,
          relevanceScore: 1.0,
        }));

        this.searchCache.set(cacheKey, { timestamp: Date.now(), results: res });
        return res;
      }

      const rawNorm = normalizeSearchText(trimmed);
      const rawNoApos = rawNorm.replace(/'/g, "");
      const slugNorm = rawNoApos.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const slugHyphenNorm = rawNorm.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      const prefixPattern = `${rawNorm}%`;
      const slugPrefixPattern = `${slugNorm}%`;
      const slugHyphenPrefixPattern = `${slugHyphenNorm}%`;
      const wordPattern = `% ${rawNorm}%`;
      const slugWordPattern = `%-${slugNorm}%`;
      const slugHyphenWordPattern = `%-${slugHyphenNorm}%`;
      const substringPattern = `%${rawNorm}%`;

      const matchConditions: Prisma.Sql[] = [
        Prisma.sql`LOWER(p.slug) LIKE ${slugPrefixPattern}`,
        Prisma.sql`LOWER(p."displayName") LIKE ${prefixPattern}`,
        Prisma.sql`LOWER(p."lastName") LIKE ${prefixPattern}`,
        Prisma.sql`LOWER(p."fullName") LIKE ${prefixPattern}`,
        Prisma.sql`LOWER(p."displayName") LIKE ${wordPattern}`,
        Prisma.sql`LOWER(p.slug) LIKE ${slugWordPattern}`,
      ];
      if (slugHyphenNorm !== slugNorm) {
        matchConditions.push(Prisma.sql`LOWER(p.slug) LIKE ${slugHyphenPrefixPattern}`);
        matchConditions.push(Prisma.sql`LOWER(p.slug) LIKE ${slugHyphenWordPattern}`);
      }

      if (rawNorm.length >= 3) {
        matchConditions.push(Prisma.sql`LOWER(p."displayName") LIKE ${substringPattern}`);
        matchConditions.push(Prisma.sql`LOWER(p."fullName") LIKE ${substringPattern}`);
        matchConditions.push(Prisma.sql`LOWER(p.slug) LIKE ${`%${slugNorm}%`}`);
      }

      const rawWordTokens = rawNoApos.split(/[\s\-,]+/).filter((t) => t.length > 0);
      if (rawWordTokens.length >= 2) {
        const tokenClauses = rawWordTokens.map((tok) => {
          const pat = `%${tok}%`;
          return Prisma.sql`(LOWER(p."displayName") LIKE ${pat} OR LOWER(p."fullName") LIKE ${pat} OR LOWER(p.slug) LIKE ${pat} OR (p."knownAs" IS NOT NULL AND LOWER(p."knownAs") LIKE ${pat}))`;
        });
        matchConditions.push(Prisma.sql`(${Prisma.join(tokenClauses, " AND ")})`);
      }

      const conditions: Prisma.Sql[] = [Prisma.sql`(${Prisma.join(matchConditions, " OR ")})`];

      if (options.positionCategory) {
        conditions.push(Prisma.sql`p."positionCategory" = ${options.positionCategory}`);
      }
      if (options.nationalityId) {
        conditions.push(Prisma.sql`p."nationalityId" = ${options.nationalityId}`);
      }
      if (options.clubId) {
        conditions.push(Prisma.sql`p."currentClubId" = ${options.clubId}`);
      }
      if (options.isRetired !== undefined) {
        conditions.push(Prisma.sql`p."isRetired" = ${options.isRetired}`);
      }

      const candidateLimit = Math.min(Math.max((limit + offset) * 5, 80), 200);

      const querySql = Prisma.sql`
        SELECT p.id, p.slug, p."firstName", p."lastName", p."fullName", p."displayName", p."knownAs",
               p."dateOfBirth", p."countryOfBirth", p."cityOfBirth", p."nationalityId", p."heightCm",
               p."preferredFoot", p."positionCategory", p."specificPosition", p."avatarUrl",
               p."currentClubId", p."marketValueEur", p."highestMarketValueEur", p."isRetired", p."trophiesWon",
               p."createdAt", p."updatedAt",
               c.id as "c_id", c.name as "c_name", c.code as "c_code", c."flagEmoji" as "c_flagEmoji", c.continent as "c_continent",
               CASE
                 WHEN LOWER(p.slug) = ${slugNorm} OR LOWER(p."displayName") = ${rawNorm} OR LOWER(p."fullName") = ${rawNorm} OR (p."knownAs" IS NOT NULL AND LOWER(p."knownAs") = ${rawNorm}) THEN 1
                 WHEN LOWER(p."displayName") LIKE ${prefixPattern} OR LOWER(p."lastName") LIKE ${prefixPattern} OR LOWER(p."fullName") LIKE ${prefixPattern} OR LOWER(p.slug) LIKE ${slugPrefixPattern} OR (p."knownAs" IS NOT NULL AND LOWER(p."knownAs") LIKE ${prefixPattern}) THEN 2
                 WHEN LOWER(p."displayName") LIKE ${wordPattern} OR LOWER(p.slug) LIKE ${slugWordPattern} THEN 3
                 ELSE 4
               END as search_rank
        FROM players p
        LEFT JOIN countries c ON p."nationalityId" = c.id
        WHERE ${Prisma.join(conditions, " AND ")}
        ORDER BY search_rank ASC, GREATEST(COALESCE(p."highestMarketValueEur", 0), COALESCE(p."marketValueEur", 0)) DESC, p."marketValueEur" DESC NULLS LAST, p."displayName" ASC
        LIMIT ${candidateLimit};
      `;

      const rows = (await this.db.$queryRaw(querySql)) as Array<{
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
        // SQL already confirmed this player matches the query.
        // calculatePlayerMatchRank is used only for fine-grained scoring;
        // if it returns null (e.g. short queries < 3 chars), we still keep
        // the player with a fallback rank so SQL-matched results are never lost.
        const match = calculatePlayerMatchRank(player, trimmed);
        ranked.push({
          player,
          matchRank: match?.rank ?? 4,
          relevanceScore: match?.score ?? 0.3,
        });
      }

      ranked.sort((a, b) => {
        if (a.matchRank !== b.matchRank) return a.matchRank - b.matchRank;
        if (a.relevanceScore !== b.relevanceScore) return b.relevanceScore - a.relevanceScore;
        const peakA = Math.max(a.player.highestMarketValueEur ?? 0, a.player.marketValueEur ?? 0);
        const peakB = Math.max(b.player.highestMarketValueEur ?? 0, b.player.marketValueEur ?? 0);
        if (peakB !== peakA) return peakB - peakA;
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
    } catch (e) {
      recordDbFailure(e);
      console.error("SQL Search error:", e);
      return this.fallbackRepo ? this.fallbackRepo.search(query, options) : [];
    }
  }
}
