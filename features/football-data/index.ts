/**
 * Football Data Platform - Public Feature Interface
 * Authoritative module boundary per docs/handbook/04_ARCHITECTURE.md
 */

// Domain Entities
export type {
  Appearance,
  Club,
  ClubGame,
  Competition,
  Country,
  DataRelease,
  ExternalIdentity,
  Game,
  GameEvent,
  GameLineup,
  MediaAsset,
  NationalTeam,
  Player,
  PlayerClubHistory,
  PlayerNationalTeamHistory,
  PlayerValuation,
  Transfer,
} from "./domain/entities";

// Value Objects & DTOs
export type {
  CareerTimelineEntry,
  CurrencyValue,
  DataReleaseStatus,
  MarketValuePoint,
  MediaAssetType,
  MediaLicenseType,
  PlayerCareer,
  PlayerMarketValueSummary,
  PositionCategory,
  PreferredFoot,
  SearchMatchRank,
  SpecificPosition,
} from "./domain/value-objects";

// Random Source Abstraction
export {
  DefaultRandomSource,
  SeededRandomSource,
  defaultRandomSource,
  type RandomSource,
} from "./domain/random-source";

// Domain Services
export { CareerResolver, type ResolveCareerInput } from "./domain/services/career-resolver";
export {
  MarketValueEngine,
  type ValuationAroundTransfer,
  type ValuationRangeStats,
} from "./domain/services/market-value-engine";
export {
  KNOWN_PLAYER_MAPPINGS,
  getPlayerCandidateMediaKeys,
  getPlayerIdForSlug,
  getSlugForPlayerId,
  type PlayerMediaMapping,
} from "./domain/player-id-slug-mapper";

// Repository Contracts
export type {
  IClubRepository,
  ICompetitionRepository,
  ICountryRepository,
  IDataReleaseRepository,
  IMatchRepository,
  INationalTeamRepository,
  IPlayerRepository,
  IPlayerValuationRepository,
  ITransferRepository,
  PlayerEligibilityFilter,
  PlayerSearchOptions,
  PlayerSearchResult,
  RandomPlayerCriteria,
} from "./domain/repository-contracts";

// Domain Errors
export {
  DataReleaseError,
  DatasetValidationError,
  DuplicateEntityError,
  EntityNotFoundError,
  FootballDataError,
  InvalidRelationshipError,
} from "./domain/errors";

// Application Services & Use Cases
export { CareerQueryService } from "./application/career-query-service";
export { ClubQueryService } from "./application/club-query-service";
export { CompetitionQueryService } from "./application/competition-query-service";
export { CreateDataReleaseUseCase, type CreateReleaseInput } from "./application/create-release";
export { GetEligiblePlayersUseCase } from "./application/get-eligible-players";
export { GetReleaseStatsUseCase, type PlatformReleaseSummary } from "./application/get-release-stats";
export { MatchQueryService } from "./application/match-query-service";
export { MarketValueQueryService } from "./application/market-value-query-service";
export { PlayerQueryService } from "./application/player-query-service";
export { FootballPlayerSearchService, type PlayerSearchDto } from "./application/player-search-service";
export { SearchPlayersUseCase } from "./application/search-players";
export {
  TicTacToeQueryService,
  type CellMatchCriteria,
  type PlayerIntersectionSummary,
} from "./application/tic-tac-toe-query-service";

// Infrastructure - Adapters
export { TransfermarktDatasetImporter, type ImportResult } from "./infrastructure/adapters/transfermarkt/importer";
export {
  StreamingTransfermarktImporter,
  type IngestionResult,
  type IngestionStats,
} from "./infrastructure/adapters/transfermarkt/streaming-importer";
export {
  generateCanonicalSlug,
  normalizePositionCategory,
  normalizePreferredFoot,
  normalizeSpecificPosition,
  TransfermarktMapper,
} from "./infrastructure/adapters/transfermarkt/mapper";
export type {
  RawClubRecord,
  RawCountryRecord,
  RawDatasetPackage,
  RawPlayerClubRecord,
  RawPlayerRecord,
  RawTransferRecord,
} from "./infrastructure/adapters/transfermarkt/schemas";
export { DatasetValidator, type ValidationResult, type ValidationStats } from "./infrastructure/adapters/transfermarkt/validator";

// Infrastructure - Media
export { MediaService, mediaService } from "./infrastructure/media/media-service";

export { CURATED_FALLBACK_PLAYERS } from "./infrastructure/persistence/curated-fallback-data";
export { InMemoryPlayerRepository } from "./infrastructure/persistence/in-memory-player-repository";
export { PrismaClubRepository } from "./infrastructure/persistence/prisma-club-repository";
export { PrismaCompetitionRepository } from "./infrastructure/persistence/prisma-competition-repository";
export { PrismaCountryRepository } from "./infrastructure/persistence/prisma-country-repository";
export { PrismaDataReleaseRepository } from "./infrastructure/persistence/prisma-data-release-repository";
export { PrismaMatchRepository } from "./infrastructure/persistence/prisma-match-repository";
export { PrismaNationalTeamRepository } from "./infrastructure/persistence/prisma-national-team-repository";
export { PrismaPlayerRepository } from "./infrastructure/persistence/prisma-player-repository";
export { PrismaPlayerValuationRepository } from "./infrastructure/persistence/prisma-player-valuation-repository";
export { PrismaTransferRepository } from "./infrastructure/persistence/prisma-transfer-repository";

// Infrastructure - Search
export {
  calculatePlayerMatchRank,
  extractSearchTokens,
  normalizeSearchText,
} from "./infrastructure/search/text-normalizer";

