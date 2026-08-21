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
import type { RandomSource } from "../../domain/random-source";
import { defaultRandomSource } from "../../domain/random-source";
import { calculatePlayerMatchRank } from "../search/text-normalizer";

export class InMemoryPlayerRepository implements IPlayerRepository {
  private players: Player[];
  private transfers: Transfer[];
  private nationalTeamHistories: PlayerNationalTeamHistory[];
  private randomSource: RandomSource;

  constructor(
    players: Player[] = [],
    transfers: Transfer[] = [],
    nationalTeamHistories: PlayerNationalTeamHistory[] = [],
    randomSource: RandomSource = defaultRandomSource
  ) {
    this.players = [...players];
    this.transfers = [...transfers];
    this.nationalTeamHistories = [...nationalTeamHistories];
    this.randomSource = randomSource;
  }

  setPlayers(players: Player[]): void {
    this.players = [...players];
  }

  setTransfers(transfers: Transfer[]): void {
    this.transfers = [...transfers];
  }

  setNationalTeamHistories(histories: PlayerNationalTeamHistory[]): void {
    this.nationalTeamHistories = [...histories];
  }

  async getById(id: string): Promise<Player | null> {
    return this.players.find((p) => p.id === id) || null;
  }

  async getBySlug(slug: string): Promise<Player | null> {
    return this.players.find((p) => p.slug === slug) || null;
  }

  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    const limit = Math.min(options.limit ?? 20, 50);
    const offset = options.offset ?? 0;
    const trimmed = query.trim();

    let candidatePool = this.players;

    if (options.positionCategory) {
      candidatePool = candidatePool.filter((p) => p.positionCategory === options.positionCategory);
    }
    if (options.nationalityId) {
      candidatePool = candidatePool.filter((p) => p.nationalityId === options.nationalityId);
    }
    if (options.clubId) {
      candidatePool = candidatePool.filter((p) =>
        p.clubHistory?.some((ch) => ch.clubId === options.clubId) || p.currentClubId === options.clubId
      );
    }
    if (options.isRetired !== undefined) {
      candidatePool = candidatePool.filter((p) => p.isRetired === options.isRetired);
    }

    if (!trimmed) {
      return candidatePool.slice(offset, offset + limit).map((player) => ({
        player,
        matchRank: 4,
        relevanceScore: 0.5,
      }));
    }

    const matches: PlayerSearchResult[] = [];

    for (const player of candidatePool) {
      const match = calculatePlayerMatchRank(player, trimmed);
      if (match) {
        matches.push({
          player,
          matchRank: match.rank,
          relevanceScore: match.score,
        });
      }
    }

    // Sort by matchRank ascending (1 is best), then score descending, then marketValueEur desc, then displayName
    matches.sort((a, b) => {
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

    return matches.slice(offset, offset + limit);
  }

  async getEligiblePlayers(filter: PlayerEligibilityFilter, limit: number = 20): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const eligible = this.players.filter((player) => {
      if (filter.positionCategories && filter.positionCategories.length > 0) {
        if (!filter.positionCategories.includes(player.positionCategory)) {
          return false;
        }
      }

      if (filter.nationalityIds && filter.nationalityIds.length > 0) {
        if (!filter.nationalityIds.includes(player.nationalityId)) {
          return false;
        }
      }

      if (filter.nationalityCodes && filter.nationalityCodes.length > 0) {
        const code = player.nationality?.code;
        if (!code || !filter.nationalityCodes.includes(code)) {
          return false;
        }
      }

      if (filter.clubIds && filter.clubIds.length > 0) {
        const historyClubIds = player.clubHistory?.map((ch) => ch.clubId) || [];
        const hasClub = filter.clubIds.some((cid) => historyClubIds.includes(cid));
        if (!hasClub) return false;
      }

      if (filter.trophiesWon && filter.trophiesWon.length > 0) {
        const playerTrophies = player.trophiesWon || [];
        const hasTrophy = filter.trophiesWon.some((t) => playerTrophies.includes(t));
        if (!hasTrophy) return false;
      }

      return true;
    });

    return eligible.slice(0, boundedLimit);
  }

  async getClubHistory(playerId: string): Promise<PlayerClubHistory[]> {
    const player = this.players.find((p) => p.id === playerId);
    return player?.clubHistory || [];
  }

  async getTransfers(playerId: string): Promise<Transfer[]> {
    return this.transfers.filter((t) => t.playerId === playerId);
  }

  async getNationalTeamHistory(playerId: string): Promise<PlayerNationalTeamHistory[]> {
    return this.nationalTeamHistories.filter((nth) => nth.playerId === playerId);
  }

  async getRandomPlayers(criteria: RandomPlayerCriteria = {}): Promise<Player[]> {
    const count = Math.min(criteria.count ?? 1, 50);
    let pool = [...this.players];

    if (criteria.positionCategory) {
      pool = pool.filter((p) => p.positionCategory === criteria.positionCategory);
    }
    if (criteria.nationalityId) {
      pool = pool.filter((p) => p.nationalityId === criteria.nationalityId);
    }
    if (criteria.clubId) {
      pool = pool.filter((p) =>
        p.clubHistory?.some((ch) => ch.clubId === criteria.clubId) || p.currentClubId === criteria.clubId
      );
    }
    if (criteria.isRetired !== undefined) {
      pool = pool.filter((p) => p.isRetired === criteria.isRetired);
    }
    if (criteria.minMarketValueEur != null) {
      pool = pool.filter((p) => (p.marketValueEur ?? 0) >= criteria.minMarketValueEur!);
    }

    const shuffled = this.randomSource.shuffle(pool);
    return shuffled.slice(0, count);
  }

  async getPlayersPlayedForBothClubs(clubIdA: string, clubIdB: string, limit: number = 20): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const clubs = p.clubHistory?.map((ch) => ch.clubId) || [];
      return clubs.includes(clubIdA) && clubs.includes(clubIdB);
    });
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByClubAndCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const clubs = p.clubHistory || [];
      const playedForClub = clubs.some((ch) => ch.clubId === clubId) || p.currentClubId === clubId;
      const playedInComp = clubs.some((ch) => ch.club?.domesticCompetitionId === competitionId);
      return playedForClub && playedInComp;
    });
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByClub(clubId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const clubs = p.clubHistory?.map((ch) => ch.clubId) || [];
      return clubs.includes(clubId) || p.currentClubId === clubId;
    });
    return matched.slice(offset, offset + boundedLimit);
  }

  async getPlayersByNationality(nationalityId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => p.nationalityId === nationalityId);
    return matched.slice(offset, offset + boundedLimit);
  }

  async getPlayersByCountry(countryId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    return this.getPlayersByNationality(countryId, limit, offset);
  }

  async getPlayersByCompetition(competitionId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    // In-memory approximation based on club competition if present
    const matched = this.players.filter((p) =>
      p.clubHistory?.some((ch) => ch.club?.domesticCompetitionId === competitionId)
    );
    return matched.slice(offset, offset + boundedLimit);
  }

  async getPlayersByNationalityAndCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const normalizedNat = nationalityId.toLowerCase();
    const matched = this.players.filter((p) => {
      const natMatch =
        p.nationalityId?.toLowerCase() === normalizedNat ||
        p.nationality?.name?.toLowerCase() === normalizedNat ||
        p.nationality?.code?.toLowerCase() === normalizedNat;
      const compMatch = p.clubHistory?.some(
        (ch) => ch.club?.domesticCompetitionId === competitionId
      );
      return natMatch && compMatch;
    });
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByBothCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const comps = new Set(
        p.clubHistory
          ?.map((ch) => ch.club?.domesticCompetitionId)
          .filter((c): c is string => Boolean(c))
      );
      return comps.has(competitionIdA) && comps.has(competitionIdB);
    });
    return matched.slice(0, boundedLimit);
  }

  async hasPlayedInCompetition(playerId: string, competitionId: string): Promise<boolean> {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return false;
    return Boolean(
      player.clubHistory?.some((ch) => ch.club?.domesticCompetitionId === competitionId)
    );
  }

  async getPlayerHonors(playerId: string) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.trophiesWon) return [];
    return player.trophiesWon.map((compId) => ({
      id: `honor_${player.id}_${compId}`,
      playerId: player.id,
      competitionId: compId,
      season: 2023,
      honorType: "WINNER",
      source: "IN_MEMORY",
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
  }

  async hasPlayerWonCompetition(playerId: string, competitionId: string): Promise<boolean> {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.trophiesWon) return false;
    return player.trophiesWon.includes(competitionId);
  }

  async getPlayersWhoWonCompetition(competitionId: string, limit: number = 20): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => p.trophiesWon?.includes(competitionId));
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByClubAndWonCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const clubs = p.clubHistory?.map((ch) => ch.clubId) || [];
      const hasClub = clubs.includes(clubId) || p.currentClubId === clubId;
      const hasWon = p.trophiesWon?.includes(competitionId);
      return hasClub && hasWon;
    });
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByNationalityAndWonCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const normalizedNat = nationalityId.toLowerCase();
    const matched = this.players.filter((p) => {
      const natMatch =
        p.nationalityId?.toLowerCase() === normalizedNat ||
        p.nationality?.name?.toLowerCase() === normalizedNat ||
        p.nationality?.code?.toLowerCase() === normalizedNat;
      const hasWon = p.trophiesWon?.includes(competitionId);
      return natMatch && hasWon;
    });
    return matched.slice(0, boundedLimit);
  }

  async getPlayersByBothWonCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 50);
    const matched = this.players.filter((p) => {
      const trophies = p.trophiesWon || [];
      return trophies.includes(competitionIdA) && trophies.includes(competitionIdB);
    });
    return matched.slice(0, boundedLimit);
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Player[]> {
    const boundedLimit = Math.min(limit, 500);
    return this.players.slice(offset, offset + boundedLimit);
  }

  async count(): Promise<number> {
    return this.players.length;
  }
}

