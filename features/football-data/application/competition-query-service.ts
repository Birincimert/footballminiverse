/**
 * Competition Query Application Service
 * Coordinates competition retrieval, major league filters, clubs, and matches.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { Club, Competition, Game } from "../domain/entities";
import type { IClubRepository, ICompetitionRepository, IMatchRepository } from "../domain/repository-contracts";

export class CompetitionQueryService {
  private readonly competitionRepo: ICompetitionRepository;
  private readonly clubRepo?: IClubRepository;
  private readonly matchRepo?: IMatchRepository;

  constructor(
    competitionRepo: ICompetitionRepository,
    clubRepo?: IClubRepository,
    matchRepo?: IMatchRepository
  ) {
    this.competitionRepo = competitionRepo;
    this.clubRepo = clubRepo;
    this.matchRepo = matchRepo;
  }

  async getCompetitionById(id: string): Promise<Competition | null> {
    if (!id) return null;
    return this.competitionRepo.getById(id.trim());
  }

  async searchCompetitions(query: string, limit?: number): Promise<Competition[]> {
    return this.competitionRepo.search(query, limit);
  }

  async getMajorCompetitions(): Promise<Competition[]> {
    return this.competitionRepo.getMajorNationalLeagues();
  }

  async getCompetitionClubs(competitionId: string): Promise<Club[]> {
    if (!competitionId || !this.clubRepo) return [];
    return this.clubRepo.getByCompetition(competitionId);
  }

  async getClubsByCompetition(competitionId: string): Promise<Club[]> {
    return this.getCompetitionClubs(competitionId);
  }

  async getCompetitionGames(
    competitionId: string,
    season?: number,
    limit?: number,
    offset?: number
  ): Promise<Game[]> {
    if (!competitionId || !this.matchRepo) return [];
    return this.matchRepo.getGamesByCompetition(competitionId, season, limit, offset);
  }
}
