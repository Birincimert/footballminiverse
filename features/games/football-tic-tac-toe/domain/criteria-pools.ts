/**
 * Football Tic-Tac-Toe - Curated Criteria Catalogs & Difficulty Pools
 * Mapped to canonical primary keys in the PostgreSQL dataset.
 * Adheres strictly to docs/handbook/04_ARCHITECTURE.md and 08_GAME_ENGINE.md.
 */

import type { GameDifficulty } from "../../core";
import type { CellCriterion } from "./types";

// ==========================================
// 1. TIER 1 CLUBS (Global Giants with Exact DB IDs)
// ==========================================
export const TIER_1_CLUBS: CellCriterion[] = [
  { id: "club-real-madrid", type: "CLUB", label: "Real Madrid", value: "418", badgeIcon: "👑", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-barcelona", type: "CLUB", label: "FC Barcelona", value: "131", badgeIcon: "🔵🔴", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-man-utd", type: "CLUB", label: "Man United", value: "985", badgeIcon: "🔴", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-man-city", type: "CLUB", label: "Man City", value: "281", badgeIcon: "🩵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-liverpool", type: "CLUB", label: "Liverpool", value: "31", badgeIcon: "🔴", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-arsenal", type: "CLUB", label: "Arsenal", value: "11", badgeIcon: "🔴⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-chelsea", type: "CLUB", label: "Chelsea", value: "631", badgeIcon: "🔵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-bayern", type: "CLUB", label: "Bayern Munich", value: "27", badgeIcon: "🔴⚪", metadata: { countryCode: "DE", flagEmoji: "🇩🇪" } },
  { id: "club-psg", type: "CLUB", label: "Paris SG", value: "583", badgeIcon: "🔵🔴", metadata: { countryCode: "FR", flagEmoji: "🇫🇷" } },
  { id: "club-juventus", type: "CLUB", label: "Juventus", value: "506", badgeIcon: "⚪⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-ac-milan", type: "CLUB", label: "AC Milan", value: "5", badgeIcon: "🔴⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-inter", type: "CLUB", label: "Inter Milan", value: "46", badgeIcon: "🔵⚫", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-atletico", type: "CLUB", label: "Atlético Madrid", value: "13", badgeIcon: "🔴⚪", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-dortmund", type: "CLUB", label: "Borussia Dortmund", value: "16", badgeIcon: "🟡⚫", metadata: { countryCode: "DE", flagEmoji: "🇩🇪" } },
  { id: "club-tottenham", type: "CLUB", label: "Tottenham", value: "148", badgeIcon: "⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
];

// ==========================================
// 2. TIER 2 CLUBS (Top European & Continental Contenders)
// ==========================================
export const TIER_2_CLUBS: CellCriterion[] = [
  { id: "club-benfica", type: "CLUB", label: "SL Benfica", value: "294", badgeIcon: "🦅", metadata: { countryCode: "PT", flagEmoji: "🇵🇹" } },
  { id: "club-porto", type: "CLUB", label: "FC Porto", value: "720", badgeIcon: "🔵⚪", metadata: { countryCode: "PT", flagEmoji: "🇵🇹" } },
  { id: "club-roma", type: "CLUB", label: "AS Roma", value: "12", badgeIcon: "🐺", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-napoli", type: "CLUB", label: "SSC Napoli", value: "6195", badgeIcon: "🔵", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-sevilla", type: "CLUB", label: "Sevilla FC", value: "368", badgeIcon: "⚪🔴", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-leverkusen", type: "CLUB", label: "Bayer Leverkusen", value: "15", badgeIcon: "🔴⚫", metadata: { countryCode: "DE", flagEmoji: "🇩🇪" } },
  { id: "club-sporting", type: "CLUB", label: "Sporting CP", value: "336", badgeIcon: "🟢⚪", metadata: { countryCode: "PT", flagEmoji: "🇵🇹" } },
  { id: "club-monaco", type: "CLUB", label: "AS Monaco", value: "162", badgeIcon: "🔴⚪", metadata: { countryCode: "FR", flagEmoji: "🇫🇷" } },
  { id: "club-lyon", type: "CLUB", label: "Olympique Lyon", value: "1041", badgeIcon: "🔵🔴", metadata: { countryCode: "FR", flagEmoji: "🇫🇷" } },
  { id: "club-marseille", type: "CLUB", label: "Marseille", value: "244", badgeIcon: "⚪🔵", metadata: { countryCode: "FR", flagEmoji: "🇫🇷" } },
  { id: "club-galatasaray", type: "CLUB", label: "Galatasaray", value: "141", badgeIcon: "🟡🔴", metadata: { countryCode: "TR", flagEmoji: "🇹🇷" } },
  { id: "club-fenerbahce", type: "CLUB", label: "Fenerbahçe", value: "36", badgeIcon: "🟡🔵", metadata: { countryCode: "TR", flagEmoji: "🇹🇷" } },
  { id: "club-besiktas", type: "CLUB", label: "Beşiktaş", value: "114", badgeIcon: "🦅", metadata: { countryCode: "TR", flagEmoji: "🇹🇷" } },
  { id: "club-aston-villa", type: "CLUB", label: "Aston Villa", value: "405", badgeIcon: "🟣🔵", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-newcastle", type: "CLUB", label: "Newcastle Utd", value: "762", badgeIcon: "⚫⚪", metadata: { countryCode: "GB", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" } },
  { id: "club-lazio", type: "CLUB", label: "SS Lazio", value: "398", badgeIcon: "🦅", metadata: { countryCode: "IT", flagEmoji: "🇮🇹" } },
  { id: "club-valencia", type: "CLUB", label: "Valencia CF", value: "1049", badgeIcon: "🦇", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-villarreal", type: "CLUB", label: "Villarreal CF", value: "1050", badgeIcon: "🟡", metadata: { countryCode: "ES", flagEmoji: "🇪🇸" } },
  { id: "club-psv", type: "CLUB", label: "PSV Eindhoven", value: "383", badgeIcon: "🔴⚪", metadata: { countryCode: "NL", flagEmoji: "🇳🇱" } },
  { id: "club-ajax", type: "CLUB", label: "Ajax", value: "610", badgeIcon: "⚪🔴", metadata: { countryCode: "NL", flagEmoji: "🇳🇱" } },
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
// 5. MAJOR DOMESTIC COMPETITIONS / LEAGUES
// ==========================================
export const COMPETITION_CRITERIA: CellCriterion[] = [
  { id: "comp-premier-league", type: "COMPETITION", label: "Premier League", value: "GB1", badgeIcon: "🦁" },
  { id: "comp-la-liga", type: "COMPETITION", label: "LaLiga", value: "ES1", badgeIcon: "🇪🇸" },
  { id: "comp-serie-a", type: "COMPETITION", label: "Serie A", value: "IT1", badgeIcon: "🇮🇹" },
  { id: "comp-bundesliga", type: "COMPETITION", label: "Bundesliga", value: "L1", badgeIcon: "🇩🇪" },
  { id: "comp-ligue-1", type: "COMPETITION", label: "Ligue 1", value: "FR1", badgeIcon: "🇫🇷" },
];

// ==========================================
// 6. DIFFICULTY POOL RESOLVER
// ==========================================
export interface CriteriaPoolBundle {
  /** Legacy alias for backward compatibility */
  rowClubPool: CellCriterion[];
  /** Legacy alias for backward compatibility */
  colPool: CellCriterion[];
  /** Categorized pools for dynamic axis generation */
  clubPool: CellCriterion[];
  nationPool: CellCriterion[];
  competitionPool: CellCriterion[];
}

export function getCriteriaPoolForDifficulty(difficulty: GameDifficulty): CriteriaPoolBundle {
  switch (difficulty) {
    case "easy": {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      const competitions = COMPETITION_CRITERIA;
      return {
        rowClubPool: clubs,
        colPool: [...nations, ...competitions],
        clubPool: clubs,
        nationPool: nations,
        competitionPool: competitions,
      };
    }
    case "medium": {
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS.slice(0, 10)];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS.slice(0, 8)];
      const competitions = COMPETITION_CRITERIA;
      return {
        rowClubPool: clubs,
        colPool: [...nations, ...competitions, ...clubs.slice(0, 6)],
        clubPool: clubs,
        nationPool: nations,
        competitionPool: competitions,
      };
    }
    case "hard": {
      // League criteria must NOT appear in Hard tier
      const clubs = [...TIER_1_CLUBS, ...TIER_2_CLUBS];
      const nations = [...TIER_1_NATIONS, ...TIER_2_NATIONS];
      return {
        rowClubPool: clubs,
        colPool: [...nations, ...clubs],
        clubPool: clubs,
        nationPool: nations,
        competitionPool: [], // Strictly no leagues in Hard
      };
    }
    case "expert": {
      // League criteria must NOT appear in Expert tier
      const clubs = [...TIER_2_CLUBS, ...TIER_1_CLUBS];
      const nations = [...TIER_2_NATIONS, ...TIER_1_NATIONS];
      return {
        rowClubPool: clubs,
        colPool: [...nations, ...clubs],
        clubPool: clubs,
        nationPool: nations,
        competitionPool: [], // Strictly no leagues in Expert
      };
    }
    default: {
      const clubs = TIER_1_CLUBS;
      const nations = TIER_1_NATIONS;
      return {
        rowClubPool: clubs,
        colPool: nations,
        clubPool: clubs,
        nationPool: nations,
        competitionPool: [],
      };
    }
  }
}
