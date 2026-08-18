/**
 * Match Query Application Service
 * Coordinates game retrieval, lineups, events, and match appearances.
 * Following docs/handbook/04_ARCHITECTURE.md #8
 */

import type { Appearance, Game, GameEvent, GameLineup } from "../domain/entities";
import type { IMatchRepository } from "../domain/repository-contracts";

export class MatchQueryService {
  private readonly matchRepo: IMatchRepository;

  constructor(matchRepo: IMatchRepository) {
    this.matchRepo = matchRepo;
  }

  async getGameById(gameId: string): Promise<Game | null> {
    if (!gameId) return null;
    return this.matchRepo.getGameById(gameId.trim());
  }

  async getGameLineup(gameId: string): Promise<GameLineup[]> {
    if (!gameId) return [];
    return this.matchRepo.getLineupsByGame(gameId.trim());
  }

  async getGameEvents(gameId: string): Promise<GameEvent[]> {
    if (!gameId) return [];
    return this.matchRepo.getEventsByGame(gameId.trim());
  }

  async getGameAppearances(gameId: string): Promise<Appearance[]> {
    if (!gameId) return [];
    return this.matchRepo.getAppearancesByGame(gameId.trim());
  }

  async getAppearancesByPlayer(playerId: string): Promise<Appearance[]> {
    if (!playerId) return [];
    return this.matchRepo.getAppearancesByPlayer(playerId.trim());
  }

  async getGamesByPlayer(playerId: string): Promise<Game[]> {
    if (!playerId) return [];
    return this.matchRepo.getGamesByPlayer(playerId.trim());
  }

  async getRecentGames(limit?: number): Promise<Game[]> {
    return this.matchRepo.getRecentGames(limit);
  }

  async getRandomGame(competitionId?: string): Promise<Game | null> {
    return this.matchRepo.getRandomGame(competitionId);
  }
}
