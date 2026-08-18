import { describe, expect, it } from "vitest";
import {
  InMemoryPlayerRepository,
  PlayerQueryService,
  ClubQueryService,
  CompetitionQueryService,
  MatchQueryService,
  CareerQueryService,
  CURATED_FALLBACK_PLAYERS,
  type IClubRepository,
  type ICompetitionRepository,
  type ITransferRepository,
  type IMatchRepository,
  type Club,
  type Competition,
} from "../../features/football-data";

describe("Phase 4 & 17: Relationship Query Layer & Centralized Domain Contracts", () => {
  const playerRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
  const playerQueryService = new PlayerQueryService(playerRepo);

  const mockClubs: Club[] = [
    {
      id: "real-madrid",
      name: "Real Madrid CF",
      shortName: "Real Madrid",
      countryId: "spain",
      domesticCompetitionId: "laliga",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "barcelona",
      name: "FC Barcelona",
      shortName: "Barcelona",
      countryId: "spain",
      domesticCompetitionId: "laliga",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockCompetitions: Competition[] = [
    {
      id: "laliga",
      name: "LaLiga",
      countryId: "spain",
      isMajorNationalLeague: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockClubRepo: IClubRepository = {
    getById: async (id: string) => mockClubs.find((c) => c.id === id) || null,
    search: async (q: string) => mockClubs.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())),
    getByCountry: async (countryId: string) => mockClubs.filter((c) => c.countryId === countryId),
    getByCompetition: async (compId: string) => mockClubs.filter((c) => c.domesticCompetitionId === compId),
    getRandomClubs: async () => mockClubs,
    getAll: async () => mockClubs,
    count: async () => mockClubs.length,
  };

  const mockCompRepo: ICompetitionRepository = {
    getById: async (id: string) => mockCompetitions.find((c) => c.id === id) || null,
    search: async (q: string) => mockCompetitions.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())),
    getByCountry: async (countryId: string) => mockCompetitions.filter((c) => c.countryId === countryId),
    getMajorNationalLeagues: async () => mockCompetitions,
    getAll: async () => mockCompetitions,
    count: async () => mockCompetitions.length,
  };

  const mockTransferRepo: ITransferRepository = {
    getByPlayer: async (playerId: string) => [
      {
        id: `tr-${playerId}-1`,
        playerId,
        toClubId: "real-madrid",
        transferYear: 2024,
        isLoan: false,
        isFree: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    getByClub: async () => [],
    getRecent: async () => [],
    count: async () => 1,
  };

  const mockMatchRepo: IMatchRepository = {
    getGameById: async () => null,
    getGamesByClub: async () => [],
    getGamesByCompetition: async () => [],
    getGamesByPlayer: async () => [],
    getRecentGames: async () => [],
    getLineupsByGame: async () => [],
    getEventsByGame: async () => [],
    getAppearancesByGame: async () => [],
    getAppearancesByPlayer: async (playerId: string) => [
      {
        id: `app-${playerId}-1`,
        gameId: "game-1",
        playerId,
        playerClubId: "real-madrid",
        competitionId: "laliga",
        yellowCards: 0,
        redCards: 0,
        goals: 1,
        assists: 1,
        minutesPlayed: 90,
        createdAt: new Date(),
      },
    ],
    getRandomGame: async () => null,
    count: async () => 1,
  };

  const clubQueryService = new ClubQueryService(mockClubRepo, playerRepo, mockMatchRepo);
  const competitionQueryService = new CompetitionQueryService(mockCompRepo, mockClubRepo, mockMatchRepo);
  const matchQueryService = new MatchQueryService(mockMatchRepo);
  const careerQueryService = new CareerQueryService(playerRepo, mockTransferRepo, mockMatchRepo);

  it("1. Resolves Player -> Clubs relationship", async () => {
    const clubs = await playerQueryService.getClubHistory("kylian-mbappe");
    expect(clubs.length).toBeGreaterThan(0);
    expect(clubs.some((c) => c.clubId === "real-madrid" || c.clubId === "418")).toBe(true);
  });

  it("2. Resolves Player -> National Teams relationship", async () => {
    const natTeams = await playerQueryService.getNationalTeamHistory("kylian-mbappe");
    expect(Array.isArray(natTeams)).toBe(true);
  });

  it("3. Resolves Player -> Competitions relationship", async () => {
    const appearances = await matchQueryService.getAppearancesByPlayer("kylian-mbappe");
    expect(appearances.length).toBeGreaterThan(0);
    expect(appearances[0].competitionId).toBe("laliga");
  });

  it("4. Resolves Player -> Appearances relationship", async () => {
    const apps = await matchQueryService.getAppearancesByPlayer("kylian-mbappe");
    expect(apps.length).toBe(1);
    expect(apps[0].minutesPlayed).toBe(90);
    expect(apps[0].goals).toBe(1);
  });

  it("5. Resolves Player -> Transfers & Career timeline", async () => {
    const career = await careerQueryService.getPlayerCareer("kylian-mbappe");
    expect(career).not.toBeNull();
    expect(career?.playerDisplayName).toBe("Kylian Mbappé");
    expect(career?.timeline.length).toBeGreaterThan(0);
  });

  it("6. Resolves Club -> Players relationship", async () => {
    const players = await clubQueryService.getPlayersByClub("real-madrid");
    expect(players.length).toBeGreaterThan(0);
    expect(players.some((p) => p.displayName.includes("Mbappé") || p.displayName.includes("Vinicius"))).toBe(true);
  });

  it("7. Resolves Club -> Competition relationship", async () => {
    const club = await clubQueryService.getClubById("real-madrid");
    expect(club).not.toBeNull();
    expect(club?.domesticCompetitionId).toBe("laliga");
  });

  it("8. Resolves Competition -> Clubs relationship", async () => {
    const clubs = await competitionQueryService.getClubsByCompetition("laliga");
    expect(clubs.length).toBe(2);
    expect(clubs.map((c) => c.id)).toContain("real-madrid");
  });

  it("9. Resolves Country -> Players relationship", async () => {
    const frenchPlayers = await playerQueryService.getPlayersByCountry("france");
    expect(frenchPlayers.length).toBeGreaterThan(0);
    expect(frenchPlayers.some((p) => p.id === "kylian-mbappe")).toBe(true);
  });

  it("10. Resolves Country -> Clubs relationship", async () => {
    const spanishClubs = await clubQueryService.getClubsByCountry("spain");
    expect(spanishClubs.length).toBe(2);
    expect(spanishClubs.map((c) => c.id)).toContain("real-madrid");
  });
});
