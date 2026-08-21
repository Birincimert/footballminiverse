/**
 * Player Popularity Scoring Engine & Country Flag Utilities
 * Strictly adheres to docs/handbook/08_GAME_ENGINE.md and 09_FOOTBALL_DOMAIN.md
 * Deterministic scoring based on valuation, club tiers, honors, and appearances.
 */

// Tier 1 Global Superclubs
export const TIER_1_SUPERCLUBS = new Set([
  "131", "barcelona", "fc-barcelona",
  "418", "real-madrid", "real-madrid-cf",
  "281", "manchester-city", "man-city",
  "27", "bayern-munich", "fc-bayern-munchen",
  "31", "liverpool", "liverpool-fc",
  "583", "paris-saint-germain", "psg", "paris-sg",
  "11", "arsenal", "arsenal-fc",
  "46", "inter-milan", "inter", "internazionale",
  "506", "juventus", "juventus-fc",
  "631", "chelsea", "chelsea-fc",
  "985", "manchester-united", "man-utd",
  "5", "ac-milan", "milan",
  "13", "atletico-madrid", "atletico",
  "16", "borussia-dortmund", "bvb",
]);

// Tier 2 Major European & Continental Heavyweights
export const TIER_2_BIGCLUBS = new Set([
  "12", "as-roma", "roma",
  "610", "ssc-napoli", "napoli",
  "148", "tottenham-hotspur", "tottenham", "spurs",
  "15", "bayer-leverkusen", "leverkusen",
  "294", "sl-benfica", "benfica",
  "336", "sporting-cp", "sporting-lisbon",
  "720", "fc-porto", "porto",
  "618", "afc-ajax", "ajax",
  "141", "galatasaray", "galatasaray-sk",
  "36", "fenerbahce", "fenerbahce-sk",
  "114", "besiktas", "besiktas-jk",
  "368", "sevilla-fc", "sevilla",
  "405", "aston-villa",
  "762", "newcastle-united", "newcastle",
  "162", "as-monaco", "monaco",
  "244", "olympique-marseille", "marseille",
  "1041", "olympique-lyon", "lyon",
  "2382", "rb-leipzig", "leipzig",
  "338", "real-sociedad",
  "1049", "valencia-cf", "valencia",
  "862", "athletic-bilbao", "athletic-club",
  "1003", "real-betis",
  "370", "lazio",
  "410", "fiorentina",
  "800", "atalanta",
  "683", "villarreal-cf", "villarreal",
]);

export interface PopularitySignals {
  marketValueEur?: number | null;
  highestMarketValueEur?: number | null;
  trophiesWon?: string[];
  honorsCount?: number;
  clubIds?: string[];
  appearancesCount?: number;
}

/**
 * Calculates a deterministic player popularity score from 0 to 100.
 *
 * Scoring breakdown:
 * - Peak & Current Valuation: 0 to 40 pts
 * - Top-tier Club Stature:    0 to 30 pts
 * - Honors & Trophies:        0 to 20 pts
 * - Longevity & Appearances:  0 to 15 pts
 */
export function calculatePlayerPopularityScore(signals: PopularitySignals): number {
  let score = 0;

  // 1. Valuation Signal (0 to 40 pts)
  const peakMv = Math.max(
    signals.marketValueEur ?? 0,
    signals.highestMarketValueEur ?? 0
  );
  if (peakMv >= 100_000_000) score += 40;
  else if (peakMv >= 70_000_000) score += 35;
  else if (peakMv >= 45_000_000) score += 30;
  else if (peakMv >= 25_000_000) score += 25;
  else if (peakMv >= 15_000_000) score += 20;
  else if (peakMv >= 8_000_000) score += 15;
  else if (peakMv >= 3_000_000) score += 10;
  else if (peakMv >= 1_000_000) score += 5;
  else if (peakMv > 0) score += 2;

  // 2. Club Stature Signal (0 to 30 pts)
  let maxClubScore = 0;
  let topClubsCount = 0;
  const clubIds = signals.clubIds || [];
  for (const cid of clubIds) {
    const normalized = (cid || "").toLowerCase().trim();
    if (TIER_1_SUPERCLUBS.has(normalized)) {
      maxClubScore = Math.max(maxClubScore, 25);
      topClubsCount++;
    } else if (TIER_2_BIGCLUBS.has(normalized)) {
      maxClubScore = Math.max(maxClubScore, 18);
      topClubsCount++;
    } else if (normalized) {
      maxClubScore = Math.max(maxClubScore, 5);
    }
  }
  score += maxClubScore;
  if (topClubsCount >= 2) score += 5; // Multi-top-club recognition bonus

  // 3. Honors & Trophies Signal (0 to 20 pts)
  const totalHonors = (signals.honorsCount ?? 0) + (signals.trophiesWon?.length ?? 0);
  if (totalHonors >= 8) score += 20;
  else if (totalHonors >= 5) score += 16;
  else if (totalHonors >= 3) score += 12;
  else if (totalHonors >= 1) score += 7;
  else if (peakMv >= 25_000_000 && maxClubScore >= 25) {
    // Inherent high-profile player bonus if honors not recorded in fallback
    score += 8;
  }

  // 4. Appearances & Longevity (0 to 15 pts)
  const apps = signals.appearancesCount ?? 0;
  if (apps >= 200 || clubIds.length >= 5) score += 15;
  else if (apps >= 100 || clubIds.length >= 3) score += 10;
  else if (apps >= 50 || clubIds.length >= 2) score += 6;
  else if (apps > 0 || clubIds.length >= 1) score += 3;

  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Converts any 2-letter country code or identifier to valid Unicode Flag Emoji.
 * Example: "SN" -> "🇸🇳", "TR" -> "🇹🇷", "FR" -> "🇫🇷", "AR" -> "🇦🇷"
 * Never returns raw text ISO codes like "SN" or "TR".
 */
export function getUnicodeFlagEmoji(codeOrIdentifier?: string | null): string {
  if (!codeOrIdentifier) return "🌐";

  const trimmed = codeOrIdentifier.trim();
  // Check if it's already an emoji (surrogate pair or regional indicator code points)
  if (/\p{Regional_Indicator}/u.test(trimmed) || /\p{Emoji}/u.test(trimmed)) {
    return trimmed;
  }

  // Handle known country slugs / names
  const slugMap: Record<string, string> = {
    senegal: "SN",
    turkey: "TR",
    turkiye: "TR",
    france: "FR",
    argentina: "AR",
    brazil: "BR",
    germany: "DE",
    spain: "ES",
    italy: "IT",
    portugal: "PT",
    england: "GB",
    netherlands: "NL",
    belgium: "BE",
    croatia: "HR",
    norway: "NO",
    uruguay: "UY",
    colombia: "CO",
    chile: "CL",
    japan: "JP",
    "south-korea": "KR",
    korea: "KR",
    egypt: "EG",
    nigeria: "NG",
    ghana: "GH",
    algeria: "DZ",
    morocco: "MA",
    poland: "PL",
    austria: "AT",
    switzerland: "CH",
    sweden: "SE",
    denmark: "DK",
    serbia: "RS",
    ukraine: "UA",
    czechia: "CZ",
    greece: "GR",
  };

  let cleanIso = trimmed.toUpperCase();
  if (slugMap[trimmed.toLowerCase()]) {
    cleanIso = slugMap[trimmed.toLowerCase()];
  }

  // If 2 ASCII letters, convert to Unicode regional indicators
  if (/^[A-Z]{2}$/.test(cleanIso)) {
    const codePoints = [...cleanIso].map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  }

  return "🌐";
}
