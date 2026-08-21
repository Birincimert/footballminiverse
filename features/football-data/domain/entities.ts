/**
 * Canonical Football Domain Entities
 * Following docs/handbook/07_DATABASE.md and 09_FOOTBALL_DOMAIN.md
 * Completely isolated from external provider schemas.
 */

import type {
  CurrencyValue,
  DataReleaseStatus,
  MediaAssetType,
  MediaLicenseType,
  PositionCategory,
  PreferredFoot,
  SpecificPosition,
} from "./value-objects";

export interface Country {
  id: string; // Canonical internal ID (e.g. "turkey", "argentina", "france")
  name: string;
  code: string; // ISO Alpha-2/Alpha-3 code (e.g. "TR", "AR", "FR")
  flagEmoji: string;
  flagUrl?: string | null;
  continent?: string | null;
  subContinent?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NationalTeam {
  id: string;
  countryId: string;
  name: string;
  shortName: string;
  gender: "MALE" | "FEMALE";
  confederation?: string | null;
  continent?: string | null;
  country?: Country;
  createdAt: Date;
  updatedAt: Date;
}

export interface Competition {
  id: string;
  code?: string | null;
  name: string;
  subType?: string | null;
  type?: string | null;
  countryId?: string | null;
  countryName?: string | null;
  domesticLeagueCode?: string | null;
  confederation?: string | null;
  isMajorNationalLeague: boolean;
  url?: string | null;
  country?: Country | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Club {
  id: string; // Canonical internal ID (e.g. "real-madrid", "galatasaray", "manchester-city")
  name: string;
  shortName?: string | null;
  countryId: string;
  domesticCompetitionId?: string | null;
  logoUrl?: string | null;
  foundedYear?: number | null;
  stadium?: string | null;
  stadiumSeats?: number | null;
  totalMarketValue?: number | null;
  squadSize?: number | null;
  primaryColor?: string | null;
  isStub?: boolean;
  country?: Country;
  createdAt: Date;
  updatedAt: Date;
}

export interface Player {
  id: string; // Canonical internal ID (e.g. "lionel-messi", "kylian-mbappe", "arda-guler")
  slug: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName: string;
  displayName: string;
  knownAs?: string | null;
  dateOfBirth?: Date | null;
  countryOfBirth?: string | null;
  cityOfBirth?: string | null;
  nationalityId: string;
  nationality?: Country;
  heightCm?: number | null;
  preferredFoot: PreferredFoot;
  positionCategory: PositionCategory;
  specificPosition?: SpecificPosition | string | null;
  avatarUrl?: string | null;
  isRetired: boolean;
  clubHistory?: PlayerClubHistory[];
  currentClubId?: string | null;
  marketValueEur?: number | null;
  highestMarketValueEur?: number | null;
  trophiesWon?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerClubHistory {
  id: string;
  playerId: string;
  clubId: string;
  club?: Club;
  startDate?: Date | null;
  endDate?: Date | null;
  startYear: number;
  endYear?: number | null;
  shirtNumber?: number | null;
  isCurrent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerNationalTeamHistory {
  id: string;
  playerId: string;
  nationalTeamId: string;
  nationalTeam?: NationalTeam;
  caps: number;
  goals: number;
  startDate?: Date | null;
  endDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerHonor {
  id: string;
  playerId: string;
  competitionId: string;
  season: number;
  clubId?: string | null;
  nationalTeamId?: string | null;
  honorType: string;
  source: string;
  competition?: Competition;
  club?: Club | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transfer {
  id: string;
  playerId: string;
  player?: Player;
  fromClubId?: string | null;
  fromClub?: Club | null;
  toClubId: string;
  toClub?: Club;
  transferDate?: Date | null;
  transferYear: number;
  fee?: CurrencyValue | null;
  isLoan: boolean;
  isFree: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerValuation {
  id: string;
  playerId: string;
  valuationDate: Date;
  marketValue: CurrencyValue;
  createdAt: Date;
}

export interface Game {
  id: string;
  competitionId: string;
  season: number;
  round?: string | null;
  date: Date;
  homeClubId: string;
  awayClubId: string;
  homeClubGoals: number;
  awayClubGoals: number;
  homeClubPosition?: number | null;
  awayClubPosition?: number | null;
  homeClubManagerName?: string | null;
  awayClubManagerName?: string | null;
  stadium?: string | null;
  attendance?: number | null;
  referee?: string | null;
  url?: string | null;
  homeClubName?: string | null;
  awayClubName?: string | null;
  aggregate?: string | null;
  competitionType?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClubGame {
  id: string;
  gameId: string;
  clubId: string;
  ownGoals: number;
  ownPosition?: number | null;
  ownManagerName?: string | null;
  opponentId: string;
  opponentGoals: number;
  opponentPosition?: number | null;
  opponentManagerName?: string | null;
  hosting?: string | null;
  isWin: number;
  createdAt: Date;
}

export interface Appearance {
  id: string;
  gameId: string;
  playerId: string;
  playerClubId: string;
  playerCurrentClubId?: string | null;
  date?: Date | null;
  competitionId: string;
  yellowCards: number;
  redCards: number;
  goals: number;
  assists: number;
  minutesPlayed: number;
  createdAt: Date;
}

export interface GameEvent {
  id: string;
  gameId: string;
  date?: Date | null;
  minute?: number | null;
  type: string;
  clubId: string;
  playerId: string;
  description?: string | null;
  playerInId?: string | null;
  playerAssistId?: string | null;
  createdAt: Date;
}

export interface GameLineup {
  id: string;
  gameId: string;
  date?: Date | null;
  playerId: string;
  clubId: string;
  playerName?: string | null;
  type?: string | null;
  position?: string | null;
  number?: number | null;
  teamCaptain: number;
  createdAt: Date;
}

export interface ExternalIdentity {
  id: string;
  entityType: "PLAYER" | "CLUB" | "COUNTRY" | "COMPETITION";
  internalId: string;
  provider: string; // e.g. "transfermarkt", "kaggle", "opta"
  externalId: string; // provider-specific ID (e.g. "28003" for Messi on Transfermarkt)
  createdAt: Date;
  updatedAt: Date;
}

export interface DataRelease {
  id: string;
  version: string; // e.g. "2026.08.15" or "2026.08.15-summer-update"
  dataDate: Date;
  importedDate: Date;
  sourceProvider: string; // e.g. "transfermarkt"
  sourceVersion?: string | null;
  playerCount: number;
  clubCount: number;
  transferCount: number;
  countryCount: number;
  status: DataReleaseStatus;
  notes?: string | null;
  previousReleaseId?: string | null;
  checksum?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaAsset {
  id: string;
  entityType: "PLAYER" | "CLUB" | "COUNTRY" | "COMPETITION";
  entityId: string;
  assetType: MediaAssetType;
  url: string;
  provider: string;
  licenseType: MediaLicenseType;
  attribution?: string | null;
  isApprovedForProduction: boolean;
  createdAt: Date;
  updatedAt: Date;
}
