/**
 * Tic-Tac-Toe Query Application Service
 * Provides intersection query and validation capabilities for Football Tic-Tac-Toe and puzzle games.
 * Following docs/handbook/04_ARCHITECTURE.md and 08_GAME_ENGINE.md
 */

import type { Player } from "../domain/entities";
import type { IPlayerRepository } from "../domain/repository-contracts";
import type { PositionCategory } from "../domain/value-objects";

export interface CellMatchCriteria {
  clubIdA?: string;
  clubIdB?: string;
  nationalityId?: string;
  nationalityCode?: string;
  positionCategory?: PositionCategory;
  trophyId?: string;
}

export interface PlayerIntersectionSummary {
  playerId: string;
  displayName: string;
  slug: string;
  avatarUrl?: string | null;
  nationalityId: string;
  nationalityCode?: string;
  positionCategory: string;
  clubs: string[];
}

export class TicTacToeQueryService {
  private readonly playerRepo: IPlayerRepository;

  constructor(playerRepo: IPlayerRepository) {
    this.playerRepo = playerRepo;
  }

  /**
   * Finds players who have played for both specified clubs.
   */
  async findPlayersWhoPlayedForBothClubs(
    clubIdA: string,
    clubIdB: string,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!clubIdA || !clubIdB) return [];
    const players = await this.playerRepo.getPlayersPlayedForBothClubs(clubIdA, clubIdB, limit);
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Finds players who played for a club and have a specific nationality.
   */
  async findPlayersByClubAndNationality(
    clubId: string,
    nationalityId: string,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!clubId || !nationalityId) return [];
    const players = await this.playerRepo.getEligiblePlayers(
      {
        clubIds: [clubId],
        nationalityIds: [nationalityId],
      },
      limit
    );
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Finds players who played for a club and belong to a specific position category.
   */
  async findPlayersByClubAndPosition(
    clubId: string,
    positionCategory: PositionCategory,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!clubId || !positionCategory) return [];
    const players = await this.playerRepo.getEligiblePlayers(
      {
        clubIds: [clubId],
        positionCategories: [positionCategory],
      },
      limit
    );
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Validates whether a player satisfies compound cell criteria.
   */
  async validatePlayerForCell(
    playerId: string,
    criteria: CellMatchCriteria
  ): Promise<{ isValid: boolean; reason?: string }> {
    if (!playerId) return { isValid: false, reason: "Player ID is required." };

    const player = await this.playerRepo.getById(playerId);
    if (!player) return { isValid: false, reason: "Player not found." };

    const clubHistory = await this.playerRepo.getClubHistory(playerId);
    const clubIds = new Set<string>();
    for (const pc of clubHistory) {
      clubIds.add(pc.clubId);
    }
    if (player.currentClubId) {
      clubIds.add(player.currentClubId);
    }

    if (criteria.clubIdA && !clubIds.has(criteria.clubIdA)) {
      return { isValid: false, reason: `Player did not play for club ${criteria.clubIdA}.` };
    }

    if (criteria.clubIdB && !clubIds.has(criteria.clubIdB)) {
      return { isValid: false, reason: `Player did not play for club ${criteria.clubIdB}.` };
    }

    if (criteria.nationalityId) {
      const targetNat = criteria.nationalityId.toLowerCase();
      const matchesNat =
        player.nationalityId?.toLowerCase() === targetNat ||
        player.countryOfBirth?.toLowerCase() === targetNat ||
        player.nationality?.name?.toLowerCase() === targetNat ||
        player.nationality?.code?.toLowerCase() === targetNat;

      if (!matchesNat) {
        return { isValid: false, reason: `Player nationality is not ${criteria.nationalityId}.` };
      }
    }

    if (
      criteria.nationalityCode &&
      player.nationality?.code?.toUpperCase() !== criteria.nationalityCode.toUpperCase()
    ) {
      return { isValid: false, reason: `Player nationality code is not ${criteria.nationalityCode}.` };
    }

    if (criteria.positionCategory && player.positionCategory !== criteria.positionCategory) {
      return { isValid: false, reason: `Player position is not ${criteria.positionCategory}.` };
    }

    if (criteria.trophyId) {
      const trophies = player.trophiesWon || [];
      if (!trophies.includes(criteria.trophyId)) {
        return { isValid: false, reason: `Player has not won trophy ${criteria.trophyId}.` };
      }
    }

    return { isValid: true };
  }

  private toSummary(p: Player): PlayerIntersectionSummary {
    const clubs = (p.clubHistory?.map((ch) => ch.clubId) || []).filter(Boolean);
    if (p.currentClubId && !clubs.includes(p.currentClubId)) {
      clubs.push(p.currentClubId);
    }

    return {
      playerId: p.id,
      displayName: p.displayName || p.fullName,
      slug: p.slug,
      avatarUrl: p.avatarUrl,
      nationalityId: p.nationalityId,
      nationalityCode: p.nationality?.code,
      positionCategory: p.positionCategory,
      clubs,
    };
  }
}
