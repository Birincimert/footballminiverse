/**
 * Football Domain Value Objects & Enums
 * Authoritative source: docs/handbook/09_FOOTBALL_DOMAIN.md
 */

export type PositionCategory = "Goalkeeper" | "Defender" | "Midfielder" | "Forward";

export type SpecificPosition =
  | "Goalkeeper"
  | "Centre-Back"
  | "Left-Back"
  | "Right-Back"
  | "Defensive Midfield"
  | "Central Midfield"
  | "Attacking Midfield"
  | "Left Winger"
  | "Right Winger"
  | "Second Striker"
  | "Centre-Forward";

export type PreferredFoot = "Left" | "Right" | "Both" | "Unknown";

export type DataReleaseStatus = "DRAFT" | "VALIDATED" | "ACTIVE" | "ARCHIVED" | "FAILED";

export type MediaAssetType = "PLAYER_AVATAR" | "CLUB_LOGO" | "COUNTRY_FLAG" | "COMPETITION_LOGO";

export type MediaLicenseType = "EDITORIAL" | "CREATIVE_COMMONS" | "PUBLIC_DOMAIN" | "OFFICIAL_PARTNER" | "INTERNAL_ASSET";

export interface CurrencyValue {
  amount: number;
  currency: string; // e.g. "EUR", "GBP", "USD"
}

export interface SearchMatchRank {
  rank: number; // 1: Exact, 2: Prefix, 3: Token Prefix, 4: Substring
  score: number; // 0 to 1 normalized relevance
}

export interface CareerTimelineEntry {
  clubId: string;
  clubName: string;
  clubShortName?: string | null;
  clubLogoUrl?: string | null;
  countryId?: string | null;
  startYear: number;
  endYear?: number | null;
  startDate?: Date | null;
  endDate?: Date | null;
  isCurrent: boolean;
  isLoan: boolean;
  isFree: boolean;
  transferFee?: CurrencyValue | null;
  shirtNumber?: number | null;
  appearancesCount?: number;
  goalsCount?: number;
}

export interface PlayerCareer {
  playerId: string;
  playerDisplayName: string;
  timeline: CareerTimelineEntry[];
  currentClub?: CareerTimelineEntry | null;
  totalClubs: number;
  isRetired: boolean;
}

export interface MarketValuePoint {
  date: Date;
  amount: number;
  currency: string;
  formatted: string;
}

export interface PlayerMarketValueSummary {
  playerId: string;
  playerDisplayName: string;
  currentValue?: CurrencyValue | null;
  highestValue?: CurrencyValue | null;
  history: MarketValuePoint[];
}

