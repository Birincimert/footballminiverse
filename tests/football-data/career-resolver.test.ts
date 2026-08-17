import { describe, expect, it } from "vitest";
import { CareerResolver } from "../../features/football-data";
import type { Appearance, Player, PlayerClubHistory, Transfer } from "../../features/football-data";

describe("CareerResolver Domain Service", () => {
  const dummyPlayer: Player = {
    id: "lionel-messi",
    slug: "lionel-messi",
    fullName: "Lionel Andrés Messi",
    displayName: "Lionel Messi",
    nationalityId: "argentina",
    preferredFoot: "Left",
    positionCategory: "Forward",
    isRetired: false,
    currentClubId: "inter-miami",
    createdAt: new Date("2004-01-01"),
    updatedAt: new Date("2026-08-15"),
  };

  const dummyClubHistory: PlayerClubHistory[] = [
    {
      id: "pc-1",
      playerId: "lionel-messi",
      clubId: "barcelona",
      club: {
        id: "barcelona",
        name: "FC Barcelona",
        shortName: "Barça",
        countryId: "spain",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      startYear: 2004,
      endYear: 2021,
      isCurrent: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "pc-2",
      playerId: "lionel-messi",
      clubId: "paris-saint-germain",
      club: {
        id: "paris-saint-germain",
        name: "Paris Saint-Germain",
        countryId: "france",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      startYear: 2021,
      endYear: 2023,
      isCurrent: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "pc-3",
      playerId: "lionel-messi",
      clubId: "inter-miami",
      club: {
        id: "inter-miami",
        name: "Inter Miami CF",
        countryId: "united-states",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      startYear: 2023,
      endYear: null,
      isCurrent: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const dummyTransfers: Transfer[] = [
    {
      id: "tr-1",
      playerId: "lionel-messi",
      fromClubId: "barcelona",
      toClubId: "paris-saint-germain",
      transferYear: 2021,
      transferDate: new Date("2021-08-10"),
      isLoan: false,
      isFree: true,
      fee: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "tr-2",
      playerId: "lionel-messi",
      fromClubId: "paris-saint-germain",
      toClubId: "inter-miami",
      transferYear: 2023,
      transferDate: new Date("2023-07-15"),
      isLoan: false,
      isFree: true,
      fee: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const dummyAppearances: Appearance[] = [
    {
      id: "app-1",
      gameId: "g-1",
      playerId: "lionel-messi",
      playerClubId: "barcelona",
      competitionId: "la-liga",
      yellowCards: 0,
      redCards: 0,
      goals: 2,
      assists: 1,
      minutesPlayed: 90,
      createdAt: new Date(),
    },
    {
      id: "app-2",
      gameId: "g-2",
      playerId: "lionel-messi",
      playerClubId: "barcelona",
      competitionId: "la-liga",
      yellowCards: 1,
      redCards: 0,
      goals: 1,
      assists: 0,
      minutesPlayed: 90,
      createdAt: new Date(),
    },
    {
      id: "app-3",
      gameId: "g-3",
      playerId: "lionel-messi",
      playerClubId: "inter-miami",
      competitionId: "mls",
      yellowCards: 0,
      redCards: 0,
      goals: 1,
      assists: 2,
      minutesPlayed: 90,
      createdAt: new Date(),
    },
  ];

  it("resolves a clean chronological timeline from club history, transfers, and appearances", () => {
    const career = CareerResolver.resolve({
      player: dummyPlayer,
      clubHistory: dummyClubHistory,
      transfers: dummyTransfers,
      appearances: dummyAppearances,
    });

    expect(career.playerId).toBe("lionel-messi");
    expect(career.totalClubs).toBe(3);
    expect(career.isRetired).toBe(false);
    expect(career.currentClub?.clubId).toBe("inter-miami");

    expect(career.timeline).toHaveLength(3);
    expect(career.timeline[0].clubId).toBe("barcelona");
    expect(career.timeline[0].startYear).toBe(2004);
    expect(career.timeline[0].endYear).toBe(2021);
    expect(career.timeline[0].appearancesCount).toBe(2);
    expect(career.timeline[0].goalsCount).toBe(3);

    expect(career.timeline[1].clubId).toBe("paris-saint-germain");
    expect(career.timeline[1].isFree).toBe(true);

    expect(career.timeline[2].clubId).toBe("inter-miami");
    expect(career.timeline[2].isCurrent).toBe(true);
    expect(career.timeline[2].appearancesCount).toBe(1);
  });

  it("handles loan detection and duplicate contiguous club records smoothly", () => {
    const loanHistory: PlayerClubHistory[] = [
      {
        id: "pc-a1",
        playerId: "player-loan",
        clubId: "club-a",
        startYear: 2020,
        endYear: 2021,
        isCurrent: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "pc-a2",
        playerId: "player-loan",
        clubId: "club-a",
        startYear: 2021,
        endYear: 2022,
        isCurrent: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const career = CareerResolver.resolve({
      player: { ...dummyPlayer, id: "player-loan" },
      clubHistory: loanHistory,
    });

    expect(career.timeline).toHaveLength(1);
    expect(career.timeline[0].clubId).toBe("club-a");
    expect(career.timeline[0].startYear).toBe(2020);
    expect(career.timeline[0].endYear).toBe(2022);
  });

  it("falls back gracefully when club history is empty and only transfers exist", () => {
    const career = CareerResolver.resolve({
      player: dummyPlayer,
      transfers: dummyTransfers,
    });

    expect(career.timeline.length).toBeGreaterThan(0);
    expect(career.timeline[0].clubId).toBe("paris-saint-germain");
  });
});
