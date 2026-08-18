/**
 * Player Query Application Service
 * Coordinates player retrieval, search, filtering, and random sampling.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { Player } from "../domain/entities";
import type {
  IPlayerRepository,
  PlayerEligibilityFilter,
  PlayerSearchOptions,
  PlayerSearchResult,
  RandomPlayerCriteria,
} from "../domain/repository-contracts";

export class PlayerQueryService {
  private readonly playerRepo: IPlayerRepository;

  constructor(playerRepo: IPlayerRepository) {
    this.playerRepo = playerRepo;
  }

  async getPlayerById(id: string): Promise<Player | null> {
    if (!id || typeof id !== "string") return null;
    return this.playerRepo.getById(id.trim());
  }

  async getPlayerBySlug(slug: string): Promise<Player | null> {
    if (!slug || typeof slug !== "string") return null;
    return this.playerRepo.getBySlug(slug.trim().toLowerCase());
  }

  async searchPlayers(query: string, options?: PlayerSearchOptions): Promise<PlayerSearchResult[]> {
    return this.playerRepo.search(query, options);
  }

  async getRandomPlayers(criteria?: RandomPlayerCriteria): Promise<Player[]> {
    return this.playerRepo.getRandomPlayers(criteria);
  }

  async getPlayersByClub(clubId: string, limit?: number, offset?: number): Promise<Player[]> {
    if (!clubId) return [];
    return this.playerRepo.getPlayersByClub(clubId, limit, offset);
  }

  async getPlayersByNationality(nationalityId: string, limit?: number, offset?: number): Promise<Player[]> {
    if (!nationalityId) return [];
    return this.playerRepo.getPlayersByNationality(nationalityId, limit, offset);
  }

  async getPlayersByCountry(countryId: string, limit?: number, offset?: number): Promise<Player[]> {
    if (!countryId) return [];
    return this.playerRepo.getPlayersByCountry(countryId, limit, offset);
  }

  async getPlayersByCompetition(competitionId: string, limit?: number, offset?: number): Promise<Player[]> {
    if (!competitionId) return [];
    return this.playerRepo.getPlayersByCompetition(competitionId, limit, offset);
  }

  async getEligiblePlayers(filter: PlayerEligibilityFilter, limit?: number): Promise<Player[]> {
    return this.playerRepo.getEligiblePlayers(filter, limit);
  }

  async getClubHistory(playerId: string) {
    if (!playerId) return [];
    return this.playerRepo.getClubHistory(playerId);
  }

  async getTransfers(playerId: string) {
    if (!playerId) return [];
    return this.playerRepo.getTransfers(playerId);
  }

  async getNationalTeamHistory(playerId: string) {
    if (!playerId) return [];
    return this.playerRepo.getNationalTeamHistory(playerId);
  }
}
