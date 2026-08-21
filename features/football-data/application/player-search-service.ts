/**
 * Authoritative Football Player Search Application Service
 * Authoritative source: docs/handbook/04_ARCHITECTURE.md and 09_FOOTBALL_DOMAIN.md
 * Global search engine operating over all 50,149 canonical players with deterministic multi-tier ranking.
 */

import type { Player } from "../domain/entities";
import type {
  IPlayerRepository,
  PlayerSearchOptions,
  PlayerSearchResult,
} from "../domain/repository-contracts";

export interface PlayerSearchDto {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  fullName: string;
  position: string;
  positionCategory: string;
  specificPosition: string;
  nationalityId: string;
  avatarUrl?: string | null;
  nationality?: {
    id: string;
    name: string;
    code: string;
    flagEmoji: string;
  };
  currentClubId?: string | null;
  clubHistory?: Array<{ clubId: string; club?: { id: string; name: string } }>;
  marketValueEur?: number | null;
  isRetired: boolean;
  matchRank: number;
  relevanceScore: number;
  media: {
    type: "verified" | "fallback";
    url: string;
  };
  player: Player; // For backward compatibility with existing tests
}

export class FootballPlayerSearchService {
  private readonly playerRepo: IPlayerRepository;

  constructor(playerRepo: IPlayerRepository) {
    this.playerRepo = playerRepo;
  }

  /**
   * Searches canonical players with multi-tier deterministic relevance ranking
   */
  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    return this.playerRepo.search(query, options);
  }

  /**
   * Searches and returns standardized lightweight DTOs ready for API consumption
   */
  async searchDto(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchDto[]> {
    const results = await this.playerRepo.search(query, options);

    return results.map((r) => {
      const p = r.player;
      const playerId = String(p?.id ?? "");
      const hasVerifiedMedia = Boolean(p?.avatarUrl);

      return {
        id: playerId,
        slug: p?.slug || "",
        name: p?.displayName || p?.fullName || "",
        displayName: p?.displayName || p?.fullName || "",
        fullName: p?.fullName || p?.displayName || "",
        position: p?.positionCategory || "Midfielder",
        positionCategory: p?.positionCategory || "Midfielder",
        specificPosition: p?.specificPosition || p?.positionCategory || "Midfielder",
        nationalityId: p?.nationalityId || "",
        avatarUrl: p?.avatarUrl,
        nationality: p?.nationality
          ? {
              id: p.nationality.id,
              name: p.nationality.name,
              code: p.nationality.code,
              flagEmoji: p.nationality.flagEmoji,
            }
          : undefined,
        currentClubId: p?.currentClubId,
        clubHistory: p?.clubHistory?.map((ch) => ({
          clubId: ch.clubId,
          club: ch.club ? { id: ch.club.id, name: ch.club.name } : undefined,
        })),
        marketValueEur: p?.marketValueEur,
        isRetired: Boolean(p?.isRetired),
        matchRank: r.matchRank,
        relevanceScore: r.relevanceScore,
        media: {
          type: hasVerifiedMedia ? "verified" : "fallback",
          url:
            p?.avatarUrl ||
            `/media/football/players/${playerId.replace(/[^a-zA-Z0-9_\-]/g, "_")}/portrait-256.webp`,
        },
        player: p,
      };
    });
  }
}
