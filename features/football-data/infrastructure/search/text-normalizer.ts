/**
 * Search Text Normalization & Match Ranking Engine
 * Authoritative source: docs/handbook/09_FOOTBALL_DOMAIN.md
 */

import type { Player } from "../../domain/entities";
import type { SearchMatchRank } from "../../domain/value-objects";

/**
 * Normalizes text for search comparison:
 * - Decomposes unicode combining characters (diacritics: é -> e, ü -> u, ç -> c, etc.)
 * - Replaces non-standard whitespace and punctuation
 * - Converts to lowercase and trims
 */
export function normalizeSearchText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0130\u0131]/g, (match) => (match === "\u0130" ? "i" : "i")) // Turkish dotted/dotless I handling
    .replace(/[\u00df]/g, "ss") // German eszett
    .replace(/[\u00f8\u00d8]/g, "o") // Nordic O
    .replace(/[\u00e6\u00c6]/g, "ae") // Nordic ae
    .toLowerCase()
    .trim();
}

/**
 * Splits text into individual searchable tokens (words)
 */
export function extractSearchTokens(text: string | null | undefined): string[] {
  const normalized = normalizeSearchText(text);
  if (!normalized) return [];
  return normalized
    .split(/[\s\-',]+/)
    .filter((token) => token.length > 0);
}

/**
 * Computes deterministic match rank for a player against a search query.
 *
 * Ranking hierarchy:
 * 1. Exact full-name match (rank: 1, score: 1.0)
 * 2. Full name starts with query prefix (rank: 2, score: 0.85)
 * 3. Individual token / surname starts with query prefix (rank: 3, score: 0.70)
 * 4. Substring containment anywhere in names (rank: 4, score: 0.50)
 *
 * Returns null if player does not match query.
 */
export function calculatePlayerMatchRank(player: Player, rawQuery: string): SearchMatchRank | null {
  const query = normalizeSearchText(rawQuery);
  if (!query) return null;

  const names = [
    player.displayName,
    player.fullName,
    player.knownAs,
    player.firstName && player.lastName ? `${player.firstName} ${player.lastName}` : null,
    player.lastName,
  ]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  if (names.length === 0) return null;

  // 1. Exact full-name / knownAs match
  if (names.some((name) => name === query)) {
    return { rank: 1, score: 1.0 };
  }

  // 2. Primary display / full name starts with query prefix
  const primaryNames = [player.displayName, player.fullName]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  if (primaryNames.some((name) => name.startsWith(query))) {
    return { rank: 2, score: 0.85 };
  }

  // 3. Any individual word token or surname starts with query prefix (e.g. searching "var" matches Raphael Varane)
  const allTokens = names.flatMap((name) => extractSearchTokens(name));
  if (allTokens.some((token) => token.startsWith(query))) {
    return { rank: 3, score: 0.70 };
  }

  // 4. Substring containment anywhere in names
  if (names.some((name) => name.includes(query))) {
    return { rank: 4, score: 0.50 };
  }

  return null;
}
