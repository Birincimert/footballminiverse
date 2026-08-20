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
    .replace(/[\u0130\u0131ıİ]/g, "i") // Turkish dotted/dotless I handling before decomposition
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0130\u0131ıİ]/g, "i")
    .replace(/[\u00df]/g, "ss") // German eszett
    .replace(/[\u00f8\u00d8øØ]/g, "o") // Nordic O
    .replace(/[\u00e6\u00c6æÆ]/g, "ae") // Nordic ae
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

  const fullName = normalizeSearchText(player.fullName);
  const slug = normalizeSearchText(player.slug);
  const slugWithSpaces = slug.replace(/[\-_]+/g, " ").trim();

  const primaryNames = [
    player.displayName,
    player.knownAs,
    player.lastName,
    player.firstName && player.lastName ? `${player.firstName} ${player.lastName}` : null,
    player.firstName,
    slugWithSpaces,
  ]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  const allNames = Array.from(new Set([...primaryNames, fullName, slug, slugWithSpaces].filter(Boolean)));
  if (allNames.length === 0) return null;

  const exactFullNames = [
    player.displayName,
    player.knownAs,
    player.fullName,
    player.slug,
    slugWithSpaces,
  ]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  // 1. Exact full identity match (displayName, knownAs, fullName, or slug)
  if (exactFullNames.some((name) => name === query)) {
    return { rank: 1, score: 1.0 };
  }

  // 2. Exact surname or token match (e.g. "Messi", "Ronaldo", "Mbappé")
  if (player.lastName && normalizeSearchText(player.lastName) === query) {
    return { rank: 1, score: 0.95 };
  }

  // 3. Primary display name or full name starts with query prefix (e.g. "raph" -> "Raphaël Varane")
  const primaryStartNames = [player.displayName, player.fullName]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  if (primaryStartNames.some((name) => name.startsWith(query))) {
    return { rank: 2, score: 0.85 };
  }

  // 3b. Multi-token match (e.g. "bruno fer", "virgil van", "douglas cos", "ruben di")
  const queryTokens = extractSearchTokens(query);
  if (queryTokens.length >= 2) {
    const candidateTokens = Array.from(
      new Set([
        ...primaryNames.flatMap((name) => extractSearchTokens(name)),
        ...extractSearchTokens(player.fullName),
        ...(player.knownAs ? extractSearchTokens(player.knownAs) : []),
      ])
    );
    const allTokensMatch = queryTokens.every((qTok) =>
      candidateTokens.some((cTok) => cTok.startsWith(qTok))
    );
    if (allTokensMatch) {
      return { rank: 2, score: 0.88 };
    }
  }

  // 4. Any individual word token in primary names, knownAs, or surname starts with query prefix (e.g. "Messi", "Varane", "Ronaldo", "Kessié")
  //    No minimum length — even 1-2 char prefixes are valid (e.g. "mb" → "Mbappé")
  const primaryTokens = Array.from(
    new Set([
      ...primaryNames.flatMap((name) => extractSearchTokens(name)),
      ...(player.knownAs ? [normalizeSearchText(player.knownAs)] : []),
      ...(player.lastName ? [normalizeSearchText(player.lastName)] : []),
    ])
  );
  if (primaryTokens.some((token) => token.startsWith(query))) {
    return { rank: 2, score: 0.85 };
  }

  // 5. Any token in secondary full name starts with query prefix (only for queries >= 3 chars or exact token)
  const fullTokens = Array.from(new Set(extractSearchTokens(fullName)));
  if (query.length >= 3 && fullTokens.some((token) => token.startsWith(query))) {
    return { rank: 2, score: 0.80 };
  }

  // 6. Substring containment inside primary display name / knownAs / full name (strictly queries >= 3 chars)
  if (query.length >= 3 && (primaryNames.some((name) => name.includes(query)) || fullName.includes(query))) {
    return { rank: 3, score: 0.60 };
  }

  return null;
}
