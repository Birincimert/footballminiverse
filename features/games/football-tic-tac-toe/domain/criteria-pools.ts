/**
 * Football Tic-Tac-Toe - Curated Criteria Catalogs & Difficulty Pools
 * Mapped to canonical primary keys in the PostgreSQL dataset.
 * Adheres strictly to docs/handbook/04_ARCHITECTURE.md and 08_GAME_ENGINE.md.
 */

import type { GameDifficulty } from "../../core";
import type {
  CellCriterion,
  CustomCategoryDefinition,
  CustomModeSettings,
  CustomValidationResult,
} from "./types";

// ==========================================
// 1. TIER 1 CLUBS (Global Giants with Exact DB IDs & Domestic Competition Metadata)
// ==========================================
export const TIER_1_CLUBS: CellCriterion[] = [
  { id: "club-real-madrid", type: "CLUB", label: "Real Madrid", value: "418", badgeIcon: "👑", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-barcelona", type: "CLUB", label: "FC Barcelona", value: "131", badgeIcon: "🔵🔴", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-man-utd", type: "CLUB", label: "Man United", value: "985", badgeIcon: "🔴", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-man-city", type: "CLUB", label: "Man City", value: "281", badgeIcon: "🩵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-liverpool", type: "CLUB", label: "Liverpool", value: "31", badgeIcon: "🔴", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-arsenal", type: "CLUB", label: "Arsenal", value: "11", badgeIcon: "🔴⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-chelsea", type: "CLUB", label: "Chelsea", value: "631", badgeIcon: "🔵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-bayern", type: "CLUB", label: "Bayern Munich", value: "27", badgeIcon: "🔴⚪", metadata: { countryCode: "DE", flagEmoji: "🇩🇪", domesticCompetitionId: "L1" } },
  { id: "club-psg", type: "CLUB", label: "Paris SG", value: "583", badgeIcon: "🔵🔴", metadata: { countryCode: "FR", flagEmoji: "🇫🇷", domesticCompetitionId: "FR1" } },
  { id: "club-juventus", type: "CLUB", label: "Juventus", value: "506", badgeIcon: "⚪⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-ac-milan", type: "CLUB", label: "AC Milan", value: "5", badgeIcon: "🔴⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-inter", type: "CLUB", label: "Inter Milan", value: "46", badgeIcon: "🔵⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-atletico", type: "CLUB", label: "Atlético Madrid", value: "13", badgeIcon: "🔴⚪", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-dortmund", type: "CLUB", label: "Borussia Dortmund", value: "16", badgeIcon: "🟡⚫", metadata: { countryCode: "DE", flagEmoji: "🇩🇪", domesticCompetitionId: "L1" } },
  { id: "club-tottenham", type: "CLUB", label: "Tottenham", value: "148", badgeIcon: "⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
];

// ==========================================
// 2. TIER 2 CLUBS (Top European & Continental Contenders)
// ==========================================
export const TIER_2_CLUBS: CellCriterion[] = [
  { id: "club-benfica", type: "CLUB", label: "SL Benfica", value: "294", badgeIcon: "🦅", metadata: { countryCode: "PT", flagEmoji: "🇵🇹", domesticCompetitionId: "PO1" } },
  { id: "club-porto", type: "CLUB", label: "FC Porto", value: "720", badgeIcon: "🔵⚪", metadata: { countryCode: "PT", flagEmoji: "🇵🇹", domesticCompetitionId: "PO1" } },
  { id: "club-roma", type: "CLUB", label: "AS Roma", value: "12", badgeIcon: "🐺", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-napoli", type: "CLUB", label: "SSC Napoli", value: "6195", badgeIcon: "🔵", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-sevilla", type: "CLUB", label: "Sevilla FC", value: "368", badgeIcon: "⚪🔴", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-leverkusen", type: "CLUB", label: "Bayer Leverkusen", value: "15", badgeIcon: "🔴⚫", metadata: { countryCode: "DE", flagEmoji: "🇩🇪", domesticCompetitionId: "L1" } },
  { id: "club-sporting", type: "CLUB", label: "Sporting CP", value: "336", badgeIcon: "🟢⚪", metadata: { countryCode: "PT", flagEmoji: "🇵🇹", domesticCompetitionId: "PO1" } },
  { id: "club-monaco", type: "CLUB", label: "AS Monaco", value: "162", badgeIcon: "🔴⚪", metadata: { countryCode: "FR", flagEmoji: "🇫🇷", domesticCompetitionId: "FR1" } },
  { id: "club-lyon", type: "CLUB", label: "Olympique Lyon", value: "1041", badgeIcon: "🔵🔴", metadata: { countryCode: "FR", flagEmoji: "🇫🇷", domesticCompetitionId: "FR1" } },
  { id: "club-marseille", type: "CLUB", label: "Marseille", value: "244", badgeIcon: "⚪🔵", metadata: { countryCode: "FR", flagEmoji: "🇫🇷", domesticCompetitionId: "FR1" } },
  { id: "club-galatasaray", type: "CLUB", label: "Galatasaray", value: "141", badgeIcon: "🟡🔴", metadata: { countryCode: "TR", flagEmoji: "🇹🇷", domesticCompetitionId: "TR1" } },
  { id: "club-fenerbahce", type: "CLUB", label: "Fenerbahçe", value: "36", badgeIcon: "🟡🔵", metadata: { countryCode: "TR", flagEmoji: "🇹🇷", domesticCompetitionId: "TR1" } },
  { id: "club-besiktas", type: "CLUB", label: "Beşiktaş", value: "114", badgeIcon: "🦅", metadata: { countryCode: "TR", flagEmoji: "🇹🇷", domesticCompetitionId: "TR1" } },
  { id: "club-aston-villa", type: "CLUB", label: "Aston Villa", value: "405", badgeIcon: "🟣🔵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-newcastle", type: "CLUB", label: "Newcastle Utd", value: "762", badgeIcon: "⚫⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", domesticCompetitionId: "GB1" } },
  { id: "club-lazio", type: "CLUB", label: "SS Lazio", value: "398", badgeIcon: "🦅", metadata: { countryCode: "IT", flagEmoji: "🇮🇹", domesticCompetitionId: "IT1" } },
  { id: "club-valencia", type: "CLUB", label: "Valencia CF", value: "1049", badgeIcon: "🦇", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-villarreal", type: "CLUB", label: "Villarreal CF", value: "1050", badgeIcon: "🟡", metadata: { countryCode: "ES", flagEmoji: "🇪🇸", domesticCompetitionId: "ES1" } },
  { id: "club-psv", type: "CLUB", label: "PSV Eindhoven", value: "383", badgeIcon: "🔴⚪", metadata: { countryCode: "NL", flagEmoji: "🇳🇱", domesticCompetitionId: "NL1" } },
  { id: "club-ajax", type: "CLUB", label: "Ajax", value: "610", badgeIcon: "⚪🔴", metadata: { countryCode: "NL", flagEmoji: "🇳🇱", domesticCompetitionId: "NL1" } },
];

// ==========================================
// 3. TIER 1 NATIONS (With Country Name Values)
// ==========================================
export const TIER_1_NATIONS: CellCriterion[] = [
  { id: "nat-brazil", type: "NATIONALITY", label: "Brazil", value: "Brazil", badgeIcon: "🇧🇷", metadata: { countryCode: "BR", flagEmoji: "🇧🇷" } },
  { id: "nat-argentina", type: "NATIONALITY", label: "Argentina", value: "Argentina", badgeIcon: "🇦🇷", metadata: { countryCode: "AR", flagEmoji: "🇦🇷" } },
  { id: "nat-france", type: "NATIONALITY", label: "France", value: "France", badgeIcon: "🇫🇷", metadata: { countryCode: "FR", flagEmoji: "🇫🇷" } },
  { id: "nat-germany", type: "NATIONALITY", label: "Germany", value: "Germany", badgeIcon: "🇩🇪", metadata: { countryCode: "DE", flagEmoji: "🇩🇪" } },
  { id: "nat-spain", type: "NATIONALITY", label: "Spain", value: "Spain", badgeIcon: "🇪🇸", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "nat-italy", type: "NATIONALITY", label: "Italy", value: "Italy", badgeIcon: "🇮🇹", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "nat-england", type: "NATIONALITY", label: "England", value: "England", badgeIcon: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", metadata: { countryCode: "GB-ENG", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "nat-portugal", type: "NATIONALITY", label: "Portugal", value: "Portugal", badgeIcon: "🇵🇹", metadata: { countryCode: "PT", flagEmoji: "🇵🇹" } },
  { id: "nat-netherlands", type: "NATIONALITY", label: "Netherlands", value: "Netherlands", badgeIcon: "🇳🇱", metadata: { countryCode: "NL", flagEmoji: "🇳🇱" } },
  { id: "nat-belgium", type: "NATIONALITY", label: "Belgium", value: "Belgium", badgeIcon: "🇧🇪", metadata: { countryCode: "BE", flagEmoji: "🇧🇪" } },
  { id: "nat-uruguay", type: "NATIONALITY", label: "Uruguay", value: "Uruguay", badgeIcon: "🇺🇾", metadata: { countryCode: "UY", flagEmoji: "🇺🇾" } },
  { id: "nat-croatia", type: "NATIONALITY", label: "Croatia", value: "Croatia", badgeIcon: "🇭🇷", metadata: { countryCode: "HR", flagEmoji: "🇭🇷" } },
];

// ==========================================
// 4. TIER 2 NATIONS
// ==========================================
export const TIER_2_NATIONS: CellCriterion[] = [
  { id: "nat-turkey", type: "NATIONALITY", label: "Turkey", value: "Turkey", badgeIcon: "🇹🇷", metadata: { countryCode: "TR", flagEmoji: "🇹🇷" } },
  { id: "nat-colombia", type: "NATIONALITY", label: "Colombia", value: "Colombia", badgeIcon: "🇨🇴", metadata: { countryCode: "CO", flagEmoji: "🇨🇴" } },
  { id: "nat-morocco", type: "NATIONALITY", label: "Morocco", value: "Morocco", badgeIcon: "🇲🇦", metadata: { countryCode: "MA", flagEmoji: "🇲🇦" } },
  { id: "nat-senegal", type: "NATIONALITY", label: "Senegal", value: "Senegal", badgeIcon: "🇸🇳", metadata: { countryCode: "SN", flagEmoji: "🇸🇳" } },
  { id: "nat-denmark", type: "NATIONALITY", label: "Denmark", value: "Denmark", badgeIcon: "🇩🇰", metadata: { countryCode: "DK", flagEmoji: "🇩🇰" } },
  { id: "nat-switzerland", type: "NATIONALITY", label: "Switzerland", value: "Switzerland", badgeIcon: "🇨🇭", metadata: { countryCode: "CH", flagEmoji: "🇨🇭" } },
  { id: "nat-sweden", type: "NATIONALITY", label: "Sweden", value: "Sweden", badgeIcon: "🇸🇪", metadata: { countryCode: "SE", flagEmoji: "🇸🇪" } },
  { id: "nat-poland", type: "NATIONALITY", label: "Poland", value: "Poland", badgeIcon: "🇵🇱", metadata: { countryCode: "PL", flagEmoji: "🇵🇱" } },
  { id: "nat-norway", type: "NATIONALITY", label: "Norway", value: "Norway", badgeIcon: "🇳🇴", metadata: { countryCode: "NO", flagEmoji: "🇳🇴" } },
  { id: "nat-japan", type: "NATIONALITY", label: "Japan", value: "Japan", badgeIcon: "🇯🇵", metadata: { countryCode: "JP", flagEmoji: "🇯🇵" } },
  { id: "nat-austria", type: "NATIONALITY", label: "Austria", value: "Austria", badgeIcon: "🇦🇹", metadata: { countryCode: "AT", flagEmoji: "🇦🇹" } },
  { id: "nat-serbia", type: "NATIONALITY", label: "Serbia", value: "Serbia", badgeIcon: "🇷🇸", metadata: { countryCode: "RS", flagEmoji: "🇷🇸" } },
  { id: "nat-nigeria", type: "NATIONALITY", label: "Nigeria", value: "Nigeria", badgeIcon: "🇳🇬", metadata: { countryCode: "NG", flagEmoji: "🇳🇬" } },
  { id: "nat-ivory-coast", type: "NATIONALITY", label: "Ivory Coast", value: "Cote d'Ivoire", badgeIcon: "🇨🇮", metadata: { countryCode: "CI", flagEmoji: "🇨🇮" } },
];

// ==========================================
// 5. DOMESTIC LEAGUES (Allowed in Easy & Medium, strictly excluded in Hard & Expert)
// ==========================================
export const DOMESTIC_LEAGUE_CRITERIA: CellCriterion[] = [
  { id: "comp-premier-league", type: "COMPETITION", label: "Premier League", value: "GB1", badgeIcon: "🦁", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "GB-ENG" } },
  { id: "comp-la-liga", type: "COMPETITION", label: "LaLiga", value: "ES1", badgeIcon: "🇪🇸", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "ES" } },
  { id: "comp-serie-a", type: "COMPETITION", label: "Serie A", value: "IT1", badgeIcon: "🇮🇹", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "IT" } },
  { id: "comp-bundesliga", type: "COMPETITION", label: "Bundesliga", value: "L1", badgeIcon: "🇩🇪", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "DE" } },
  { id: "comp-ligue-1", type: "COMPETITION", label: "Ligue 1", value: "FR1", badgeIcon: "🇫🇷", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "FR" } },
  { id: "comp-super-lig", type: "COMPETITION", label: "Süper Lig", value: "TR1", badgeIcon: "🇹🇷", metadata: { competitionType: "DOMESTIC_LEAGUE", countryCode: "TR" } },
];

// ==========================================
// 6. CONTINENTAL & INTERNATIONAL COMPETITIONS (Allowed across all difficulty tiers)
// ==========================================
export const CONTINENTAL_COMPETITION_CRITERIA: CellCriterion[] = [
  { id: "comp-champions-league", type: "COMPETITION", label: "Champions League Winner", value: "CL", badgeIcon: "⭐", metadata: { competitionType: "CONTINENTAL_CUP", honorRequirement: "WINNER" } },
  { id: "comp-europa-league", type: "COMPETITION", label: "Europa League Winner", value: "EL", badgeIcon: "🏆", metadata: { competitionType: "CONTINENTAL_CUP", honorRequirement: "WINNER" } },
  { id: "comp-conference-league", type: "COMPETITION", label: "Conference League Winner", value: "UCOL", badgeIcon: "🛡️", metadata: { competitionType: "CONTINENTAL_CUP", honorRequirement: "WINNER" } },
  { id: "comp-world-cup", type: "COMPETITION", label: "World Cup Winner", value: "FIWC", badgeIcon: "🌍", metadata: { competitionType: "INTERNATIONAL_CUP", honorRequirement: "WINNER" } },
  { id: "comp-uefa-euro", type: "COMPETITION", label: "UEFA Euro Winner", value: "EURO", badgeIcon: "🇪🇺", metadata: { competitionType: "INTERNATIONAL_CUP", honorRequirement: "WINNER" } },
  { id: "comp-copa-america", type: "COMPETITION", label: "Copa América Winner", value: "COPA", badgeIcon: "🌎", metadata: { competitionType: "INTERNATIONAL_CUP", honorRequirement: "WINNER" } },
];

/**
 * Backward compatibility alias
 */
export const COMPETITION_CRITERIA = [...DOMESTIC_LEAGUE_CRITERIA, ...CONTINENTAL_COMPETITION_CRITERIA];

/**
 * Checks whether two criteria form a direct/obvious club ↔ own domestic league pair.
 * For example: PSG (583) + Ligue 1 (FR1), Real Madrid (418) + LaLiga (ES1), Liverpool (31) + Premier League (GB1).
 */
export function isObviousClubLeaguePair(c1: CellCriterion, c2: CellCriterion): boolean {
  if (c1.type === "CLUB" && c2.type === "COMPETITION") {
    if (c2.metadata?.competitionType === "DOMESTIC_LEAGUE" && c1.metadata?.domesticCompetitionId === c2.value) {
      return true;
    }
  }
  if (c2.type === "CLUB" && c1.type === "COMPETITION") {
    if (c1.metadata?.competitionType === "DOMESTIC_LEAGUE" && c2.metadata?.domesticCompetitionId === c1.value) {
      return true;
    }
  }
  return false;
}

// ==========================================
// 7. DIFFICULTY POOL RESOLVER
// ==========================================
export interface CriteriaPoolBundle {
  /** All eligible criteria for independent randomization */
  eligiblePool: CellCriterion[];
  clubPool: CellCriterion[];
  nationPool: CellCriterion[];
  domesticLeaguePool: CellCriterion[];
  continentalCupPool: CellCriterion[];
  /** Legacy alias for backward compatibility */
  rowClubPool: CellCriterion[];
  /** Legacy alias for backward compatibility */
  colPool: CellCriterion[];
  competitionPool: CellCriterion[];
}

const DIFFICULTY_POOL_CACHE = new Map<GameDifficulty, CriteriaPoolBundle>();

export function getCriteriaPoolForDifficulty(difficulty: GameDifficulty): CriteriaPoolBundle {
  const cached = DIFFICULTY_POOL_CACHE.get(difficulty);
  if (cached) {
    return cached;
  }

  let bundle: CriteriaPoolBundle;
  switch (difficulty) {
    case "easy": {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      const domesticLeagues = DOMESTIC_LEAGUE_CRITERIA;
      // Section 7: Easy mode includes UEFA Champions League Winner (CL), but excludes Europa League (EL) and Conference League (UCOL)
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA.filter((c) => c.value === "CL");
      const eligiblePool = [...clubs, ...nations, ...domesticLeagues, ...continentalCups];

      bundle = {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: domesticLeagues,
        continentalCupPool: continentalCups,
        competitionPool: [...domesticLeagues, ...continentalCups],
        rowClubPool: clubs,
        colPool: [...nations, ...domesticLeagues],
      };
      break;
    }
    case "medium": {
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS.slice(0, 10)];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS.slice(0, 8)];
      const domesticLeagues = DOMESTIC_LEAGUE_CRITERIA;
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...domesticLeagues, ...continentalCups];

      bundle = {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: domesticLeagues,
        continentalCupPool: continentalCups,
        competitionPool: [...domesticLeagues, ...continentalCups],
        rowClubPool: clubs,
        colPool: [...nations, ...domesticLeagues, ...clubs.slice(0, 6)],
      };
      break;
    }
    case "hard": {
      // Domestic leagues must NOT appear in Hard tier, BUT Continental/International Cups ARE permitted
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS];
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...continentalCups];

      bundle = {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [], // Strictly no domestic leagues in Hard
        continentalCupPool: continentalCups,
        competitionPool: continentalCups,
        rowClubPool: clubs,
        colPool: [...nations, ...clubs, ...continentalCups],
      };
      break;
    }
    case "expert": {
      // Domestic leagues must NOT appear in Expert tier, BUT Continental/International Cups ARE permitted
      const clubs = [...TIER_2_CLUBS, ...TIER_1_CLUBS];
      const nations = [...TIER_2_NATIONS, ...TIER_1_NATIONS];
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...continentalCups];

      bundle = {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [], // Strictly no domestic leagues in Expert
        continentalCupPool: continentalCups,
        competitionPool: continentalCups,
        rowClubPool: clubs,
        colPool: [...nations, ...clubs, ...continentalCups],
      };
      break;
    }
    default: {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      const eligiblePool = [...clubs, ...nations];

      bundle = {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [],
        continentalCupPool: [],
        competitionPool: [],
        rowClubPool: clubs,
        colPool: nations,
      };
      break;
    }
  }

  DIFFICULTY_POOL_CACHE.set(difficulty, bundle);
  return bundle;
}

// ==========================================
// 8. CUSTOM MODE CATALOG & VALIDATION
// ==========================================

export const ALL_CANONICAL_CRITERIA: CellCriterion[] = [
  ...TIER_1_CLUBS,
  ...TIER_2_CLUBS,
  ...TIER_1_NATIONS,
  ...TIER_2_NATIONS,
  ...DOMESTIC_LEAGUE_CRITERIA,
  ...CONTINENTAL_COMPETITION_CRITERIA,
];

const CANONICAL_CRITERIA_MAP = new Map<string, CellCriterion>(
  ALL_CANONICAL_CRITERIA.map((c) => [c.id, c])
);

export const CUSTOM_CRITERIA_CATEGORIES: CustomCategoryDefinition[] = [
  {
    key: "CLUBS",
    labelKey: "game.ticTacToe.custom.categories.clubs",
    descriptionKey: "game.ticTacToe.custom.categories.clubsDesc",
    icon: "🛡️",
    criteria: [...TIER_1_CLUBS, ...TIER_2_CLUBS],
  },
  {
    key: "NATIONALITIES",
    labelKey: "game.ticTacToe.custom.categories.nationalities",
    descriptionKey: "game.ticTacToe.custom.categories.nationalitiesDesc",
    icon: "🌍",
    criteria: [...TIER_1_NATIONS, ...TIER_2_NATIONS],
  },
  {
    key: "DOMESTIC_LEAGUES",
    labelKey: "game.ticTacToe.custom.categories.domesticLeagues",
    descriptionKey: "game.ticTacToe.custom.categories.domesticLeaguesDesc",
    icon: "🏟️",
    criteria: DOMESTIC_LEAGUE_CRITERIA,
  },
  {
    key: "CHAMPIONS_LEAGUE",
    labelKey: "game.ticTacToe.custom.categories.championsLeague",
    descriptionKey: "game.ticTacToe.custom.categories.championsLeagueDesc",
    icon: "⭐",
    criteria: CONTINENTAL_COMPETITION_CRITERIA.filter((c) => c.value === "CL"),
  },
  {
    key: "EUROPA_LEAGUE",
    labelKey: "game.ticTacToe.custom.categories.europaLeague",
    descriptionKey: "game.ticTacToe.custom.categories.europaLeagueDesc",
    icon: "🏆",
    criteria: CONTINENTAL_COMPETITION_CRITERIA.filter((c) => c.value === "EL"),
  },
  {
    key: "CONFERENCE_LEAGUE",
    labelKey: "game.ticTacToe.custom.categories.conferenceLeague",
    descriptionKey: "game.ticTacToe.custom.categories.conferenceLeagueDesc",
    icon: "🛡️",
    criteria: CONTINENTAL_COMPETITION_CRITERIA.filter((c) => c.value === "UCOL"),
  },
  {
    key: "INTERNATIONAL_CUPS",
    labelKey: "game.ticTacToe.custom.categories.internationalCups",
    descriptionKey: "game.ticTacToe.custom.categories.internationalCupsDesc",
    icon: "🌎",
    criteria: CONTINENTAL_COMPETITION_CRITERIA.filter((c) =>
      ["FIWC", "EURO", "COPA"].includes(c.value)
    ),
  },
];

export const CUSTOM_SETTINGS_STORAGE_KEY = "fmv_ttt_custom_settings_v1";

/**
 * Default Custom Mode criteria selection (all Tier 1 & 2 Clubs, Tier 1 & 2 Nations, Domestic Leagues, and UCL/EL/International Cups)
 */
export function getDefaultCustomCriteriaIds(): string[] {
  return ALL_CANONICAL_CRITERIA.map((c) => c.id);
}

/**
 * Filters raw IDs against canonical catalog, removing duplicates and unknown/deprecated IDs.
 */
export function sanitizeCustomCriteriaIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const item of ids) {
    if (typeof item === "string" && CANONICAL_CRITERIA_MAP.has(item) && !seen.has(item)) {
      seen.add(item);
      valid.push(item);
    }
  }
  return valid;
}

/**
 * Validates whether a user-selected subset of criteria IDs can structurally form a valid 3x3 board.
 * Rules:
 * 1. At least 6 distinct canonical criteria are required (3 rows + 3 columns).
 * 2. Because NATIONALITY x NATIONALITY intersections are invalid, at most 3 NATIONALITY criteria
 *    can be placed on a 3x3 board (all on the same axis). Thus:
 *    - At least 3 non-NATIONALITY criteria are required.
 *    - `nonNationalityCount + Math.min(3, nationalityCount)` must be >= 6.
 */
export function validateCustomCriteriaSelection(enabledIds: string[]): CustomValidationResult {
  const sanitized = sanitizeCustomCriteriaIds(enabledIds);
  const criteria = sanitized
    .map((id) => CANONICAL_CRITERIA_MAP.get(id))
    .filter((c): c is CellCriterion => Boolean(c));

  const nationalityCount = criteria.filter((c) => c.type === "NATIONALITY").length;
  const nonNationalityCount = criteria.length - nationalityCount;

  if (criteria.length < 6) {
    return {
      isValid: false,
      errorCode: "MIN_SIX_CRITERIA",
      validCriteriaCount: criteria.length,
      nonNationalityCount,
      nationalityCount,
    };
  }

  if (nonNationalityCount === 0) {
    return {
      isValid: false,
      errorCode: "NATIONALITY_ONLY_INVALID",
      validCriteriaCount: criteria.length,
      nonNationalityCount,
      nationalityCount,
    };
  }

  if (nonNationalityCount < 3 || nonNationalityCount + Math.min(3, nationalityCount) < 6) {
    return {
      isValid: false,
      errorCode: "INSUFFICIENT_NON_NATIONALITY_CRITERIA",
      validCriteriaCount: criteria.length,
      nonNationalityCount,
      nationalityCount,
    };
  }

  return {
    isValid: true,
    validCriteriaCount: criteria.length,
    nonNationalityCount,
    nationalityCount,
  };
}

/**
 * Builds a CriteriaPoolBundle strictly from the user's enabled criteria IDs.
 */
export function getCustomCriteriaPoolBundle(enabledIds: string[]): CriteriaPoolBundle {
  const sanitized = sanitizeCustomCriteriaIds(enabledIds);
  const eligiblePool = sanitized
    .map((id) => CANONICAL_CRITERIA_MAP.get(id))
    .filter((c): c is CellCriterion => Boolean(c));

  const clubPool = eligiblePool.filter((c) => c.type === "CLUB");
  const nationPool = eligiblePool.filter((c) => c.type === "NATIONALITY");
  const domesticLeaguePool = eligiblePool.filter(
    (c) => c.type === "COMPETITION" && c.metadata?.competitionType === "DOMESTIC_LEAGUE"
  );
  const continentalCupPool = eligiblePool.filter(
    (c) => c.type === "COMPETITION" && c.metadata?.competitionType !== "DOMESTIC_LEAGUE"
  );
  const competitionPool = [...domesticLeaguePool, ...continentalCupPool];

  return {
    eligiblePool,
    clubPool,
    nationPool,
    domesticLeaguePool,
    continentalCupPool,
    competitionPool,
    rowClubPool: clubPool,
    colPool: [...nationPool, ...competitionPool, ...clubPool],
  };
}

/**
 * Safely parses and normalizes persisted CustomModeSettings from JSON/localStorage.
 * Falls back to default settings if corrupt, missing, or invalid version.
 */
export function parseCustomModeSettings(rawJson: string | null | undefined): CustomModeSettings {
  const fallback: CustomModeSettings = {
    version: 1,
    enabledCriteriaIds: getDefaultCustomCriteriaIds(),
    updatedAt: Date.now(),
  };

  if (!rawJson || typeof rawJson !== "string") {
    return fallback;
  }

  try {
    const parsed = JSON.parse(rawJson) as Partial<CustomModeSettings>;
    if (!parsed || typeof parsed !== "object" || parsed.version !== 1) {
      return fallback;
    }
    const sanitizedIds = sanitizeCustomCriteriaIds(parsed.enabledCriteriaIds);
    if (sanitizedIds.length === 0) {
      return fallback;
    }
    return {
      version: 1,
      enabledCriteriaIds: sanitizedIds,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return fallback;
  }
}
