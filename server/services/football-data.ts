/**
 * Football Data Platform - Server Service Singletons
 * Initialized with Prisma database client.
 * Server-only boundary.
 */

import { db } from "../db/client";
import {
  CURATED_FALLBACK_PLAYERS,
  InMemoryPlayerRepository,
  CareerQueryService,
  ClubQueryService,
  CompetitionQueryService,
  MarketValueQueryService,
  MatchQueryService,
  FootballPlayerSearchService,
  PlayerQueryService,
  PrismaClubRepository,
  PrismaCompetitionRepository,
  PrismaCountryRepository,
  PrismaDataReleaseRepository,
  PrismaMatchRepository,
  PrismaNationalTeamRepository,
  PrismaPlayerRepository,
  PrismaPlayerValuationRepository,
  PrismaTransferRepository,
  TicTacToeQueryService,
} from "../../features/football-data";

// Fallback high-reliability in-memory repository (used if DB connection drops or is cold)
export const fallbackPlayerRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);

// Repositories
export const playerRepository = new PrismaPlayerRepository(db, undefined, fallbackPlayerRepo);
export const clubRepository = new PrismaClubRepository(db);
export const competitionRepository = new PrismaCompetitionRepository(db);
export const countryRepository = new PrismaCountryRepository(db);
export const nationalTeamRepository = new PrismaNationalTeamRepository(db);
export const transferRepository = new PrismaTransferRepository(db);
export const valuationRepository = new PrismaPlayerValuationRepository(db);
export const matchRepository = new PrismaMatchRepository(db);
export const dataReleaseRepository = new PrismaDataReleaseRepository(db);

// Query Services
export const playerQueryService = new PlayerQueryService(playerRepository);
export const footballPlayerSearchService = new FootballPlayerSearchService(playerRepository);
export const clubQueryService = new ClubQueryService(clubRepository, playerRepository, matchRepository);
export const careerQueryService = new CareerQueryService(playerRepository, transferRepository, matchRepository);
export const marketValueQueryService = new MarketValueQueryService(playerRepository, valuationRepository);
export const competitionQueryService = new CompetitionQueryService(competitionRepository, clubRepository, matchRepository);
export const matchQueryService = new MatchQueryService(matchRepository);
export const ticTacToeQueryService = new TicTacToeQueryService(playerRepository);
