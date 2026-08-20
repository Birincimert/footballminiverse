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
  competitionId?: string;
  competitionLabel?: string;
  competitionIdB?: string;
  competitionLabelB?: string;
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
   * Finds players with a specific nationality who played in a specific competition/league.
   */
  async findPlayersByNationalityAndCompetition(
    nationalityId: string,
    competitionId: string,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!nationalityId || !competitionId) return [];
    const players = await this.playerRepo.getPlayersByNationalityAndCompetition(
      nationalityId,
      competitionId,
      limit
    );
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Finds players who played in two distinct competitions/leagues.
   */
  async findPlayersByBothCompetitions(
    competitionIdA: string,
    competitionIdB: string,
    limit: number = 20
  ): Promise<PlayerIntersectionSummary[]> {
    if (!competitionIdA || !competitionIdB) return [];
    const players = await this.playerRepo.getPlayersByBothCompetitions(
      competitionIdA,
      competitionIdB,
      limit
    );
    return players.map((p) => this.toSummary(p));
  }

  /**
   * Validates whether a player satisfies compound cell criteria authoritatively.
   */
  async validatePlayerForCell(
    playerId: string,
    criteria: CellMatchCriteria
  ): Promise<{
    isValid: boolean;
    code?: string;
    params?: Record<string, string | number>;
    reason?: string;
  }> {
    if (!playerId) {
      return {
        isValid: false,
        code: "PLAYER_NOT_SELECTED",
        reason: "No footballer was selected.",
      };
    }

    const player = await this.playerRepo.getById(playerId);
    if (!player) {
      return {
        isValid: false,
        code: "PLAYER_NOT_FOUND",
        reason: "Footballer not found in database.",
      };
    }

    const playerName = player.displayName || player.fullName;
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

    // 1. Club A check
    if (criteria.clubIdA && !clubIds.has(criteria.clubIdA)) {
      const clubName = criteria.clubLabelA || "the specified club";
      return {
        isValid: false,
        code: "PLAYER_NOT_AT_CLUB",
        params: { player: playerName, club: clubName },
        reason: `${playerName} did not play for ${clubName}.`,
      };
    }

    // 2. Club B check (for Club x Club cells)
    if (criteria.clubIdB && !clubIds.has(criteria.clubIdB)) {
      const clubName = criteria.clubLabelB || "the specified club";
      return {
        isValid: false,
        code: "PLAYER_NOT_AT_CLUB",
        params: { player: playerName, club: clubName },
        reason: `${playerName} did not play for ${clubName}.`,
      };
    }

    // 3. Competition / League check (first competition)
    if (criteria.competitionId) {
      let playedInLeague = compIds.has(criteria.competitionId);
      if (!playedInLeague) {
        playedInLeague = await this.playerRepo.hasPlayedInCompetition(
          playerId,
          criteria.competitionId
        );
      }

      if (!playedInLeague) {
        const compName = criteria.competitionLabel || criteria.competitionId;
        return {
          isValid: false,
          code: "PLAYER_NOT_IN_COMPETITION",
          params: { player: playerName, competition: compName },
          reason: `${playerName} never played in ${compName}.`,
        };
      }
    }

    // 3b. Competition / League check (second competition for Competition x Competition cells)
    if (criteria.competitionIdB) {
      let playedInLeagueB = compIds.has(criteria.competitionIdB);
      if (!playedInLeagueB) {
        playedInLeagueB = await this.playerRepo.hasPlayedInCompetition(
          playerId,
          criteria.competitionIdB
        );
      }

      if (!playedInLeagueB) {
        const compName = criteria.competitionLabelB || criteria.competitionIdB;
        return {
          isValid: false,
          code: "PLAYER_NOT_IN_COMPETITION",
          params: { player: playerName, competition: compName },
          reason: `${playerName} never played in ${compName}.`,
        };
      }
    }

    // 4. Nationality check (strictly canonical nationality, never countryOfBirth)
    if (criteria.nationalityId) {
      const targetNat = criteria.nationalityId.toLowerCase();
      const matchesNat =
        player.nationalityId?.toLowerCase() === targetNat ||
        player.nationality?.name?.toLowerCase() === targetNat ||
        player.nationality?.code?.toLowerCase() === targetNat;

      if (!matchesNat) {
        const natName = criteria.nationalityLabel || criteria.nationalityId;
        return {
          isValid: false,
          code: "PLAYER_NOT_NATIONALITY",
          params: { player: playerName, nationality: natName },
          reason: `${playerName} does not represent ${natName}.`,
        };
      }
    }

    if (
      criteria.nationalityCode &&
      player.nationality?.code?.toUpperCase() !== criteria.nationalityCode.toUpperCase()
    ) {
      const natName = criteria.nationalityLabel || criteria.nationalityCode;
      return {
        isValid: false,
        code: "PLAYER_NOT_NATIONALITY",
        params: { player: playerName, nationality: natName },
        reason: `${playerName} does not represent ${natName}.`,
      };
    }

    // 5. Trophy / Achievement check
    if (criteria.trophyId) {
      const trophies = player.trophiesWon || [];
      if (!trophies.includes(criteria.trophyId)) {
        return {
          isValid: false,
          code: "PLAYER_NOT_TROPHY",
          params: { player: playerName, trophy: criteria.trophyId },
          reason: `${playerName} has not won the ${criteria.trophyId}.`,
        };
      }
    }

    return {
      isValid: true,
      code: "MOVE_VALID",
      params: { player: playerName },
    };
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
