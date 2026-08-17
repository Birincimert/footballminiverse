import { describe, expect, it } from "vitest";
import { MatchQueryService } from "../../features/football-data";
import type { Appearance, Game, GameEvent, GameLineup, IMatchRepository } from "../../features/football-data";

class MockMatchRepository implements IMatchRepository {
  private games: Game[] = [
    {
      id: "game-101",
      competitionId: "champions-league",
      season: 2024,
      round: "Final",
      date: new Date("2024-06-01"),
      homeClubId: "real-madrid",
      awayClubId: "borussia-dortmund",
      homeClubGoals: 2,
      awayClubGoals: 0,
      stadium: "Wembley Stadium",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  private lineups: GameLineup[] = [
    {
      id: "lineup-1",
      gameId: "game-101",
      playerId: "vinicius-junior",
      clubId: "real-madrid",
      playerName: "Vinicius Junior",
      position: "Left Winger",
      number: 7,
      teamCaptain: 0,
      createdAt: new Date(),
    },
  ];

  private events: GameEvent[] = [
    {
      id: "event-1",
      gameId: "game-101",
      minute: 74,
      type: "Goals",
      clubId: "real-madrid",
      playerId: "dani-carvajal",
      description: "Header from corner",
      createdAt: new Date(),
    },
    {
      id: "event-2",
      gameId: "game-101",
      minute: 83,
      type: "Goals",
      clubId: "real-madrid",
      playerId: "vinicius-junior",
      description: "Left foot shot",
      createdAt: new Date(),
    },
  ];

  async getGameById(gameId: string): Promise<Game | null> {
    return this.games.find((g) => g.id === gameId) || null;
  }
  async getGamesByClub(clubId: string): Promise<Game[]> {
    return this.games.filter((g) => g.homeClubId === clubId || g.awayClubId === clubId);
  }
  async getGamesByCompetition(competitionId: string): Promise<Game[]> {
    return this.games.filter((g) => g.competitionId === competitionId);
  }
  async getGamesByPlayer(): Promise<Game[]> {
    return this.games;
  }
  async getRecentGames(): Promise<Game[]> {
    return this.games;
  }
  async getLineupsByGame(gameId: string): Promise<GameLineup[]> {
    return this.lineups.filter((l) => l.gameId === gameId);
  }
  async getEventsByGame(gameId: string): Promise<GameEvent[]> {
    return this.events.filter((e) => e.gameId === gameId);
  }
  async getAppearancesByGame(): Promise<Appearance[]> {
    return [];
  }
  async getAppearancesByPlayer(): Promise<Appearance[]> {
    return [];
  }
  async getRandomGame(): Promise<Game | null> {
    return this.games[0] || null;
  }
  async count(): Promise<number> {
    return this.games.length;
  }
}

describe("MatchQueryService & Match Repository", () => {
  const repo = new MockMatchRepository();
  const service = new MatchQueryService(repo);

  it("retrieves game by id", async () => {
    const game = await service.getGameById("game-101");
    expect(game).not.toBeNull();
    expect(game?.id).toBe("game-101");
    expect(game?.competitionId).toBe("champions-league");
    expect(game?.homeClubGoals).toBe(2);
  });

  it("retrieves lineups for a match", async () => {
    const lineup = await service.getGameLineup("game-101");
    expect(lineup).toHaveLength(1);
    expect(lineup[0].playerName).toBe("Vinicius Junior");
    expect(lineup[0].number).toBe(7);
  });

  it("retrieves events for a match in chronological order", async () => {
    const events = await service.getGameEvents("game-101");
    expect(events).toHaveLength(2);
    expect(events[0].minute).toBe(74);
    expect(events[1].minute).toBe(83);
  });
});
