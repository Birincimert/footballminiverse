/**
 * Football Tic-Tac-Toe - Curated Criteria Catalogs & Difficulty Pools
 * Mapped to canonical primary keys in the PostgreSQL dataset.
 * Adheres strictly to docs/handbook/04_ARCHITECTURE.md and 08_GAME_ENGINE.md.
 */

import type { GameDifficulty } from "../../core";
import type { CellCriterion } from "./types";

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

export function getCriteriaPoolForDifficulty(difficulty: GameDifficulty): CriteriaPoolBundle {
  switch (difficulty) {
    case "easy": {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      const domesticLeagues = DOMESTIC_LEAGUE_CRITERIA;
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA.slice(0, 3); // CL, EL, UCOL
      const eligiblePool = [...clubs, ...nations, ...domesticLeagues, ...continentalCups];

      return {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: domesticLeagues,
        continentalCupPool: continentalCups,
        competitionPool: [...domesticLeagues, ...continentalCups],
        rowClubPool: clubs,
        colPool: [...nations, ...domesticLeagues],
      };
    }
    case "medium": {
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS.slice(0, 10)];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS.slice(0, 8)];
      const domesticLeagues = DOMESTIC_LEAGUE_CRITERIA;
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...domesticLeagues, ...continentalCups];

      return {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: domesticLeagues,
        continentalCupPool: continentalCups,
        competitionPool: [...domesticLeagues, ...continentalCups],
        rowClubPool: clubs,
        colPool: [...nations, ...domesticLeagues, ...clubs.slice(0, 6)],
      };
    }
    case "hard": {
      // Domestic leagues must NOT appear in Hard tier, BUT Continental/International Cups ARE permitted
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS];
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...continentalCups];

      return {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [], // Strictly no domestic leagues in Hard
        continentalCupPool: continentalCups,
        competitionPool: continentalCups,
        rowClubPool: clubs,
        colPool: [...nations, ...clubs, ...continentalCups],
      };
    }
    case "expert": {
      // Domestic leagues must NOT appear in Expert tier, BUT Continental/International Cups ARE permitted
      const clubs = [...TIER_2_CLUBS, ...TIER_1_CLUBS];
      const nations = [...TIER_2_NATIONS, ...TIER_1_NATIONS];
      const continentalCups = CONTINENTAL_COMPETITION_CRITERIA;
      const eligiblePool = [...clubs, ...nations, ...continentalCups];

      return {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [], // Strictly no domestic leagues in Expert
        continentalCupPool: continentalCups,
        competitionPool: continentalCups,
        rowClubPool: clubs,
        colPool: [...nations, ...clubs, ...continentalCups],
      };
    }
    default: {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      const eligiblePool = [...clubs, ...nations];

      return {
        eligiblePool,
        clubPool: clubs,
        nationPool: nations,
        domesticLeaguePool: [],
        continentalCupPool: [],
        competitionPool: [],
        rowClubPool: clubs,
        colPool: nations,
      };
    }
  }
}
