/**
 * Provider-Independent Repository Interfaces
 * Following docs/handbook/04_ARCHITECTURE.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 */

import type {
  Appearance,
  Club,
  Competition,
  Country,
  DataRelease,
  Game,
  GameEvent,
  GameLineup,
  NationalTeam,
  Player,
  PlayerClubHistory,
  PlayerHonor,
  PlayerNationalTeamHistory,
  PlayerValuation,
  Transfer,
} from "./entities";
import type { PositionCategory } from "./value-objects";

export interface PlayerSearchOptions {
  limit?: number;
  offset?: number;
  positionCategory?: PositionCategory;
  nationalityId?: string;
  clubId?: string;
  isRetired?: boolean;
}

export interface PlayerSearchResult {
  player: Player;
  matchRank: number; // 1: Exact, 2: Prefix, 3: Token Prefix, 4: Substring
  relevanceScore: number;
}

export interface PlayerEligibilityFilter {
  clubIds?: string[];
  nationalityIds?: string[];
  nationalityCodes?: string[];
  positionCategories?: PositionCategory[];
  trophiesWon?: string[];
}

export interface RandomPlayerCriteria {
  count?: number;
  positionCategory?: PositionCategory;
  nationalityId?: string;
  clubId?: string;
  isRetired?: boolean;
  minMarketValueEur?: number;
}

export interface IPlayerRepository {
  getById(id: string): Promise<Player | null>;
  getBySlug(slug: string): Promise<Player | null>;
  search(query: string, options?: PlayerSearchOptions): Promise<PlayerSearchResult[]>;
  getEligiblePlayers(filter: PlayerEligibilityFilter, limit?: number): Promise<Player[]>;
  getClubHistory(playerId: string): Promise<PlayerClubHistory[]>;
  getTransfers(playerId: string): Promise<Transfer[]>;
  getNationalTeamHistory(playerId: string): Promise<PlayerNationalTeamHistory[]>;
  getRandomPlayers(criteria?: RandomPlayerCriteria): Promise<Player[]>;
  getPlayersPlayedForBothClubs(clubIdA: string, clubIdB: string, limit?: number): Promise<Player[]>;
  getPlayersByClubAndCompetition(clubId: string, competitionId: string, limit?: number): Promise<Player[]>;
  getPlayersByClub(clubId: string, limit?: number, offset?: number): Promise<Player[]>;
  getPlayersByNationality(nationalityId: string, limit?: number, offset?: number): Promise<Player[]>;
  getPlayersByCountry(countryId: string, limit?: number, offset?: number): Promise<Player[]>;
  getPlayersByCompetition(competitionId: string, limit?: number, offset?: number): Promise<Player[]>;
  getPlayersByNationalityAndCompetition(nationalityId: string, competitionId: string, limit?: number): Promise<Player[]>;
  getPlayersByBothCompetitions(competitionIdA: string, competitionIdB: string, limit?: number): Promise<Player[]>;
  hasPlayedInCompetition(playerId: string, competitionId: string): Promise<boolean>;
  getPlayerHonors(playerId: string): Promise<PlayerHonor[]>;
  hasPlayerWonCompetition(playerId: string, competitionId: string): Promise<boolean>;
  getPlayersWhoWonCompetition(competitionId: string, limit?: number): Promise<Player[]>;
  getPlayersByClubAndWonCompetition(clubId: string, competitionId: string, limit?: number): Promise<Player[]>;
  getPlayersByNationalityAndWonCompetition(nationalityId: string, competitionId: string, limit?: number): Promise<Player[]>;
  getPlayersByBothWonCompetitions(competitionIdA: string, competitionIdB: string, limit?: number): Promise<Player[]>;
  getAll(limit?: number, offset?: number): Promise<Player[]>;
  count(): Promise<number>;
}

export interface IClubRepository {
  getById(id: string): Promise<Club | null>;
  search(query: string, limit?: number): Promise<Club[]>;
  getByCountry(countryId: string, limit?: number): Promise<Club[]>;
  getByCompetition(competitionId: string): Promise<Club[]>;
  getRandomClubs(count?: number, countryId?: string): Promise<Club[]>;
  getAll(limit?: number, offset?: number): Promise<Club[]>;
  count(): Promise<number>;
}

export interface ICompetitionRepository {
  getById(id: string): Promise<Competition | null>;
  search(query: string, limit?: number): Promise<Competition[]>;
  getByCountry(countryId: string): Promise<Competition[]>;
  getMajorNationalLeagues(): Promise<Competition[]>;
  getAll(limit?: number, offset?: number): Promise<Competition[]>;
  count(): Promise<number>;
}

export interface INationalTeamRepository {
  getById(id: string): Promise<NationalTeam | null>;
  getByCountry(countryId: string): Promise<NationalTeam | null>;
  getPlayers(nationalTeamId: string, limit?: number): Promise<PlayerNationalTeamHistory[]>;
  getAll(): Promise<NationalTeam[]>;
  count(): Promise<number>;
}

export interface ICountryRepository {
  getById(id: string): Promise<Country | null>;
  getByCode(code: string): Promise<Country | null>;
  search(query: string, limit?: number): Promise<Country[]>;
  getAll(): Promise<Country[]>;
  count(): Promise<number>;
}

export interface ITransferRepository {
  getByPlayer(playerId: string): Promise<Transfer[]>;
  getByClub(clubId: string, limit?: number): Promise<Transfer[]>;
  getRecent(limit?: number): Promise<Transfer[]>;
  count(): Promise<number>;
}

export interface IPlayerValuationRepository {
  getByPlayer(playerId: string): Promise<PlayerValuation[]>;
  getLatestByPlayer(playerId: string): Promise<PlayerValuation | null>;
  getHighestByPlayer(playerId: string): Promise<PlayerValuation | null>;
  getValuationNearDate(playerId: string, targetDate: Date): Promise<PlayerValuation | null>;
}

export interface IMatchRepository {
  getGameById(gameId: string): Promise<Game | null>;
  getGamesByClub(clubId: string, limit?: number, offset?: number): Promise<Game[]>;
  getGamesByCompetition(competitionId: string, season?: number, limit?: number, offset?: number): Promise<Game[]>;
  getGamesByPlayer(playerId: string, limit?: number, offset?: number): Promise<Game[]>;
  getRecentGames(limit?: number): Promise<Game[]>;
  getLineupsByGame(gameId: string): Promise<GameLineup[]>;
  getEventsByGame(gameId: string): Promise<GameEvent[]>;
  getAppearancesByGame(gameId: string): Promise<Appearance[]>;
  getAppearancesByPlayer(playerId: string, limit?: number, offset?: number): Promise<Appearance[]>;
  getRandomGame(competitionId?: string): Promise<Game | null>;
  count(): Promise<number>;
}

export interface IDataReleaseRepository {
  getLatestActive(): Promise<DataRelease | null>;
  getByVersion(version: string): Promise<DataRelease | null>;
  getAll(): Promise<DataRelease[]>;
  create(release: Omit<DataRelease, "id" | "createdAt" | "updatedAt">): Promise<DataRelease>;
  updateStatus(id: string, status: DataRelease["status"]): Promise<DataRelease>;
}

