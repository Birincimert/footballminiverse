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
  clubLabelA?: string;
  clubIdB?: string;
  clubLabelB?: string;
  nationalityId?: string;
  nationalityLabel?: string;
  nationalityCode?: string;
  positionCategory?: PositionCategory;
  positionLabel?: string;
  competitionId?: string;
  competitionLabel?: string;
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
   * Finds players who played for a club and in a specific domestic competition/league.
   */
  async findPlayersByClubAndCompetition(
    clubId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!clubId || !competitionId) return [];
    const players = await this.playerRepo.getPlayersByClubAndCompetition(clubId, competitionId, limit);
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Validates whether a player satisfies compound cell criteria.
   */
  async validatePlayerForCell(
    playerId: string,
    criteria: CellMatchCriteria
  ): Promise<{ isValid: boolean; reason?: string }> {
    if (!playerId) return { isValid: false, reason: "Oyuncu seçilmedi." };

    const player = await this.playerRepo.getById(playerId);
    if (!player) return { isValid: false, reason: "Oyuncu bulunamadı." };

    const clubHistory = await this.playerRepo.getClubHistory(playerId);
    const clubIds = new Set<string>();
    const compIds = new Set<string>();

    for (const pc of clubHistory) {
      clubIds.add(pc.clubId);
      if (pc.club?.domesticCompetitionId) {
        compIds.add(pc.club.domesticCompetitionId);
      }
    }
    if (player.currentClubId) {
      clubIds.add(player.currentClubId);
    }

    if (criteria.clubIdA && !clubIds.has(criteria.clubIdA)) {
      const name = criteria.clubLabelA || "ilgili kulüpte";
      return { isValid: false, reason: `Oyuncu ${name} kulübünde oynamadı.` };
    }

    if (criteria.clubIdB && !clubIds.has(criteria.clubIdB)) {
      const name = criteria.clubLabelB || "ilgili kulüpte";
      return { isValid: false, reason: `Oyuncu ${name} kulübünde oynamadı.` };
    }

    if (criteria.competitionId) {
      // Check if player ever played in this league/competition
      let playedInLeague = compIds.has(criteria.competitionId);
      if (!playedInLeague) {
        // Double check via player clubs in repository
        const matches = await this.playerRepo.getPlayersByClubAndCompetition(
          player.currentClubId || (clubHistory[0]?.clubId ?? ""),
          criteria.competitionId,
          10
        );
        playedInLeague = matches.some((p) => p.id === playerId);
      }

      if (!playedInLeague) {
        const compName = criteria.competitionLabel || criteria.competitionId;
        return { isValid: false, reason: `Oyuncu ${compName} liginde hiç oynamadı.` };
      }
    }

    if (criteria.nationalityId) {
      const targetNat = criteria.nationalityId.toLowerCase();
      const matchesNat =
        player.nationalityId?.toLowerCase() === targetNat ||
        player.countryOfBirth?.toLowerCase() === targetNat ||
        player.nationality?.name?.toLowerCase() === targetNat ||
        player.nationality?.code?.toLowerCase() === targetNat;

      if (!matchesNat) {
        const natName = criteria.nationalityLabel || criteria.nationalityId;
        return { isValid: false, reason: `Oyuncunun milliyeti ${natName} değil.` };
      }
    }

    if (
      criteria.nationalityCode &&
      player.nationality?.code?.toUpperCase() !== criteria.nationalityCode.toUpperCase()
    ) {
      const natName = criteria.nationalityLabel || criteria.nationalityCode;
      return { isValid: false, reason: `Oyuncunun milliyeti ${natName} değil.` };
    }

    if (criteria.positionCategory && player.positionCategory !== criteria.positionCategory) {
      const posName = criteria.positionLabel || criteria.positionCategory;
      return { isValid: false, reason: `Oyuncunun mevkisi ${posName} değil.` };
    }

    if (criteria.trophyId) {
      const trophies = player.trophiesWon || [];
      if (!trophies.includes(criteria.trophyId)) {
        return { isValid: false, reason: `Oyuncu ${criteria.trophyId} kupasını kazanmadı.` };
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
