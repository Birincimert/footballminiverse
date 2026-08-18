/**
 * Club Query Application Service
 * Coordinates club retrieval, squad inspection, search, and match history.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { Club, Game, Player } from "../domain/entities";
import type { IClubRepository, IMatchRepository, IPlayerRepository } from "../domain/repository-contracts";

export class ClubQueryService {
  private readonly clubRepo: IClubRepository;
  private readonly playerRepo?: IPlayerRepository;
  private readonly matchRepo?: IMatchRepository;

  constructor(
    clubRepo: IClubRepository,
    playerRepo?: IPlayerRepository,
    matchRepo?: IMatchRepository
  ) {
    this.clubRepo = clubRepo;
    this.playerRepo = playerRepo;
    this.matchRepo = matchRepo;
  }

  async getClubById(id: string): Promise<Club | null> {
    if (!id) return null;
    return this.clubRepo.getById(id.trim());
  }

  async searchClubs(query: string, limit?: number): Promise<Club[]> {
    return this.clubRepo.search(query, limit);
  }

  async getClubSquad(clubId: string, limit?: number): Promise<Player[]> {
    if (!clubId || !this.playerRepo) return [];
    return this.playerRepo.getPlayersByClub(clubId, limit);
  }

  async getPlayersByClub(clubId: string, limit?: number): Promise<Player[]> {
    return this.getClubSquad(clubId, limit);
  }

  async getClubMatches(clubId: string, limit?: number, offset?: number): Promise<Game[]> {
    if (!clubId || !this.matchRepo) return [];
    return this.matchRepo.getGamesByClub(clubId, limit, offset);
  }

  async getClubsByCountry(countryId: string, limit?: number): Promise<Club[]> {
    if (!countryId) return [];
    return this.clubRepo.getByCountry(countryId, limit);
  }

  async getClubsByCompetition(competitionId: string): Promise<Club[]> {
    if (!competitionId) return [];
    return this.clubRepo.getByCompetition(competitionId);
  }

  async getRandomClubs(count?: number, countryId?: string): Promise<Club[]> {
    return this.clubRepo.getRandomClubs(count, countryId);
  }
}
