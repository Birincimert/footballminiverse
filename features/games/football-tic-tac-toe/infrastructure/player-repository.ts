/**
 * Player Data Repository Contract & In-Memory Implementation
 * Following docs/handbook/10_DATA_PROVIDER_ARCHITECTURE.md
 */

import type { Criterion, Player } from "../domain/types";
import { checkPlayerSatisfiesCriterion } from "../domain/rules";
import { FOOTBALL_PLAYERS_DATASET } from "./dataset";

export interface IPlayerRepository {
  searchPlayers(query: string, limit?: number): Promise<Player[]>;
  getEligiblePlayers(rowCriterion: Criterion, colCriterion: Criterion, limit?: number): Promise<Player[]>;
  getPlayerById(id: string): Promise<Player | null>;
  getAllPlayers(): Promise<Player[]>;
}

/**
 * Normalizes text for search comparison:
 * - Case-insensitive
 * - Accent / diacritic insensitive (e.g., Mbappé -> mbappe, Raphaël -> raphael)
 * - Whitespace-trimmed
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Computes deterministic match rank for a player against a search query.
 * Lower rank means higher relevance.
 * Returns null if player does NOT match the query on any name field.
 *
 * Ranking criteria:
 * 1. Exact full-name match
 * 2. Name starts with query
 * 3. Individual name word token starts with query (e.g. last name starts with query)
 * 4. Name contains query
 */
export function getPlayerNameMatchRank(player: Player, query: string): number | null {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return null;

  const names = [player.displayName, player.fullName, player.knownAs]
    .filter((n): n is string => Boolean(n))
    .map(normalizeSearchText);

  // 1. Exact full-name match
  if (names.some((n) => n === normQuery)) {
    return 1;
  }

  // 2. Name starts with query
  if (names.some((n) => n.startsWith(normQuery))) {
    return 2;
  }

  // 3. Name token starts with query (e.g., "var" -> "varane", "ronaldo" -> "ronaldo")
  const allTokens = names.flatMap((n) => n.split(/\s+/));
  if (allTokens.some((t) => t.startsWith(normQuery))) {
    return 3;
  }

  // 4. Name contains query as substring
  if (names.some((n) => n.includes(normQuery))) {
    return 4;
  }

  return null;
}

export class InMemoryPlayerRepository implements IPlayerRepository {
  private players: Player[];

  constructor(players: Player[] = FOOTBALL_PLAYERS_DATASET) {
    this.players = players;
  }

  async searchPlayers(query: string, limit: number = 8): Promise<Player[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return this.players.slice(0, limit);
    }

    // Strict name matching & ranking
    const matchesWithRank: { player: Player; rank: number }[] = [];

    for (const player of this.players) {
      const rank = getPlayerNameMatchRank(player, trimmed);
      if (rank !== null) {
        matchesWithRank.push({ player, rank });
      }
    }

    // Sort by rank ascending, then alphabetically by displayName
    matchesWithRank.sort((a, b) => {
      if (a.rank !== b.rank) {
        return a.rank - b.rank;
      }
      return a.player.displayName.localeCompare(b.player.displayName);
    });

    return matchesWithRank.map((m) => m.player).slice(0, limit);
  }

  async getEligiblePlayers(
    rowCriterion: Criterion,
    colCriterion: Criterion,
    limit: number = 8
  ): Promise<Player[]> {
    const eligible = this.players.filter(
      (player) =>
        checkPlayerSatisfiesCriterion(player, rowCriterion) &&
        checkPlayerSatisfiesCriterion(player, colCriterion)
    );

    return eligible.slice(0, limit);
  }

  async getPlayerById(id: string): Promise<Player | null> {
    const player = this.players.find((p) => p.id === id);
    return player || null;
  }

  async getAllPlayers(): Promise<Player[]> {
    return [...this.players];
  }
}

// Default singleton repository instance
export const playerRepository = new InMemoryPlayerRepository();
