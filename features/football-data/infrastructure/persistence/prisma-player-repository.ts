/**
 * Composite Prisma Player Repository Implementation
 * Composes specialized repositories (Search, Query, Relationship) behind the unified IPlayerRepository contract.
 * Following docs/handbook/04_ARCHITECTURE.md, 07_DATABASE.md, and Single Responsibility Principle.
 */

import type { PrismaClient } from "@prisma/client";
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
import { PlayerSearchRepository } from "./player-search-repository";
import { PlayerQueryRepository } from "./player-query-repository";
import { PlayerRelationshipRepository } from "./player-relationship-repository";

export class PrismaPlayerRepository implements IPlayerRepository {
  private readonly searchRepo: PlayerSearchRepository;
  private readonly queryRepo: PlayerQueryRepository;
  private readonly relationshipRepo: PlayerRelationshipRepository;

  constructor(
    db: PrismaClient,
    randomSource: RandomSource = defaultRandomSource,
    fallbackRepo?: IPlayerRepository
  ) {
    this.searchRepo = new PlayerSearchRepository(db, fallbackRepo);
    this.queryRepo = new PlayerQueryRepository(db, randomSource, fallbackRepo);
    this.relationshipRepo = new PlayerRelationshipRepository(db, fallbackRepo);
  }

  // --- Search & Ranking ---
  async search(query: string, options: PlayerSearchOptions = {}): Promise<PlayerSearchResult[]> {
    return this.searchRepo.search(query, options);
  }

  // --- Entity Lookups & Primary Queries ---
  async getById(id: string): Promise<Player | null> {
    return this.queryRepo.getById(id);
  }

  async getBySlug(slug: string): Promise<Player | null> {
    return this.queryRepo.getBySlug(slug);
  }

  async getRandomPlayers(criteria: RandomPlayerCriteria = {}): Promise<Player[]> {
    return this.queryRepo.getRandomPlayers(criteria);
  }

  async getAll(limit: number = 50, offset: number = 0): Promise<Player[]> {
    return this.queryRepo.getAll(limit, offset);
  }

  async count(): Promise<number> {
    return this.queryRepo.count();
  }

  // --- Graph Relationships & History ---
  async getEligiblePlayers(filter: PlayerEligibilityFilter, limit: number = 20): Promise<Player[]> {
    return this.relationshipRepo.getEligiblePlayers(filter, limit);
  }

  async getClubHistory(playerId: string): Promise<PlayerClubHistory[]> {
    return this.relationshipRepo.getClubHistory(playerId);
  }

  async getTransfers(playerId: string): Promise<Transfer[]> {
    return this.relationshipRepo.getTransfers(playerId);
  }

  async getNationalTeamHistory(playerId: string): Promise<PlayerNationalTeamHistory[]> {
    return this.relationshipRepo.getNationalTeamHistory(playerId);
  }

  async getPlayersPlayedForBothClubs(
    clubIdA: string,
    clubIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
  }

  async getPlayersByClubAndCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit);
  }

  async getPlayersByClub(clubId: string, limit: number = 20, offset: number = 0): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByClub(clubId, limit, offset);
  }

  async getPlayersByNationality(
    nationalityId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByNationality(nationalityId, limit, offset);
  }

  async getPlayersByCountry(
    countryId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByCountry(countryId, limit, offset);
  }

  async getPlayersByCompetition(
    competitionId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByCompetition(competitionId, limit, offset);
  }

  async getPlayersByNationalityAndCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByNationalityAndCompetition(nationalityId, competitionId, limit);
  }

  async getPlayersByBothCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByBothCompetitions(competitionIdA, competitionIdB, limit);
  }

  async hasPlayedInCompetition(playerId: string, competitionId: string): Promise<boolean> {
    return this.relationshipRepo.hasPlayedInCompetition(playerId, competitionId);
  }

  async getPlayerHonors(playerId: string) {
    return this.relationshipRepo.getPlayerHonors(playerId);
  }

  async hasPlayerWonCompetition(playerId: string, competitionId: string): Promise<boolean> {
    return this.relationshipRepo.hasPlayerWonCompetition(playerId, competitionId);
  }

  async getPlayersWhoWonCompetition(competitionId: string, limit: number = 20): Promise<Player[]> {
    return this.relationshipRepo.getPlayersWhoWonCompetition(competitionId, limit);
  }

  async getPlayersByClubAndWonCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByClubAndWonCompetition(clubId, competitionId, limit);
  }

  async getPlayersByNationalityAndWonCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByNationalityAndWonCompetition(nationalityId, competitionId, limit);
  }

  async getPlayersByBothWonCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<Player[]> {
    return this.relationshipRepo.getPlayersByBothWonCompetitions(competitionIdA, competitionIdB, limit);
  }
}

export {
  PlayerSearchRepository,
  PlayerQueryRepository,
  PlayerRelationshipRepository,
};
