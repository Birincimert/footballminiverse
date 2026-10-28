import { describe, expect, it } from "vitest";
import { db } from "../../server/db/client";
import { PrismaPlayerRepository } from "../../features/football-data/infrastructure/persistence/prisma-player-repository";
import { PlayerRelationshipRepository } from "../../features/football-data/infrastructure/persistence/player-relationship-repository";
import { TicTacToeQueryService } from "../../features/football-data/application/tic-tac-toe-query-service";

describe("Trophy & Player Honors Architecture Correctness", () => {
  const playerRepo = new PrismaPlayerRepository(db);
  const repo = new PlayerRelationshipRepository(db);
  const queryService = new TicTacToeQueryService(playerRepo);

  it("should retrieve structured player honors with club and competition references", async () => {
    // Query a player known to have won trophies (e.g. Cristiano Ronaldo or Lionel Messi or Luka Modric)
    const playersWithHonors = await db.playerHonor.findMany({
      take: 5,
      select: { playerId: true },
      distinct: ["playerId"],
    });

    expect(playersWithHonors.length).toBeGreaterThan(0);
    const samplePlayerId = playersWithHonors[0].playerId;

    const honors = await repo.getPlayerHonors(samplePlayerId);
    expect(honors.length).toBeGreaterThan(0);
    for (const honor of honors) {
      expect(honor.playerId).toBe(samplePlayerId);
      expect(honor.honorType).toBe("WINNER");
      expect(honor.competitionId).toBeDefined();
      expect(honor.season).toBeGreaterThan(1900);
      expect([
        "DERIVED_MATCH_FINAL",
        "DERIVED_LEAGUE_STANDINGS",
        "DERIVED_MATCH_EVENTS",
        "CANONICAL_HISTORICAL_RECORD",
      ]).toContain(honor.source);
    }
  });

  it("should accurately distinguish players who played in competition vs won competition", async () => {
    // 1. Fetch UCL winners
    const uclWinners = await repo.getPlayersWhoWonCompetition("CL", 10);
    expect(uclWinners.length).toBeGreaterThan(0);

    for (const winner of uclWinners) {
      const hasWon = await repo.hasPlayerWonCompetition(winner.id, "CL");
      expect(hasWon).toBe(true);

      const hasPlayed = await repo.hasPlayedInCompetition(winner.id, "CL");
      expect(hasPlayed).toBe(true);
    }
  });

  it("should query players by club and won competition correctly", async () => {
    // Real Madrid (418) Champions League (CL) winners
    const rmClWinners = await repo.getPlayersByClubAndWonCompetition("418", "CL", 10);
    expect(rmClWinners.length).toBeGreaterThan(0);

    for (const player of rmClWinners) {
      const hasWon = await repo.hasPlayerWonCompetition(player.id, "CL");
      expect(hasWon).toBe(true);
    }
  });

  it("should query players by nationality and won competition correctly", async () => {
    // Brazilian players who won Champions League
    const brazilClWinners = await repo.getPlayersByNationalityAndWonCompetition("Brazil", "CL", 10);
    expect(brazilClWinners.length).toBeGreaterThan(0);

    for (const player of brazilClWinners) {
      const hasWon = await repo.hasPlayerWonCompetition(player.id, "CL");
      expect(hasWon).toBe(true);
    }
  });

  it("should query players who won both distinct competitions", async () => {
    // Players who won both Champions League (CL) and Premier League (GB1)
    const doubleWinners = await repo.getPlayersByBothWonCompetitions("CL", "GB1", 10);
    expect(doubleWinners.length).toBeGreaterThan(0);

    for (const player of doubleWinners) {
      const wonCL = await repo.hasPlayerWonCompetition(player.id, "CL");
      const wonGB1 = await repo.hasPlayerWonCompetition(player.id, "GB1");
      expect(wonCL).toBe(true);
      expect(wonGB1).toBe(true);
    }
  });

  it("should validate TicTacToe cell correctly for WINNER vs PLAYED requirements", async () => {
    const uclWinners = await repo.getPlayersWhoWonCompetition("CL", 1);
    expect(uclWinners.length).toBeGreaterThan(0);
    const winnerPlayer = uclWinners[0];

    // Validation for WINNER requirement when player is a winner -> should be valid
    const validResult = await queryService.validatePlayerForCell(winnerPlayer.id, {
      competitionId: "CL",
      competitionRequirement: "WINNER",
      competitionLabel: "Champions League",
    });
    expect(validResult.isValid).toBe(true);

    // Validation for a non-winner player against WINNER requirement -> should return PLAYER_NOT_WON_COMPETITION
    const nonWinner = await db.player.findFirst({
      where: {
        NOT: {
          trophiesWon: {
            has: "CL",
          },
        },
      },
      select: { id: true, displayName: true },
    });

    if (nonWinner) {
      const invalidResult = await queryService.validatePlayerForCell(nonWinner.id, {
        competitionId: "CL",
        competitionRequirement: "WINNER",
        competitionLabel: "Champions League",
      });
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.code).toBe("PLAYER_NOT_WON_COMPETITION");
    }
  });
});
