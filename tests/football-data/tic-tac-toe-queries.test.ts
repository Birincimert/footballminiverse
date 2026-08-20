import { describe, expect, it } from "vitest";
import {
  InMemoryPlayerRepository,
  TicTacToeQueryService,
} from "../../features/football-data";
import type { Player } from "../../features/football-data";

describe("TicTacToeQueryService (Intersection Engine)", () => {
  const dummyPlayers: Player[] = [
    {
      id: "cristiano-ronaldo",
      slug: "cristiano-ronaldo",
      fullName: "Cristiano Ronaldo dos Santos Aveiro",
      displayName: "Cristiano Ronaldo",
      nationalityId: "portugal",
      nationality: {
        id: "portugal",
        name: "Portugal",
        code: "PT",
        flagEmoji: "🇵🇹",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      preferredFoot: "Right",
      positionCategory: "Forward",
      isRetired: false,
      currentClubId: "al-nassr",
      trophiesWon: ["BALLON_DOR", "CHAMPIONS_LEAGUE"],
      clubHistory: [
        {
          id: "pc-1",
          playerId: "cristiano-ronaldo",
          clubId: "manchester-united",
          startYear: 2003,
          endYear: 2009,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "pc-2",
          playerId: "cristiano-ronaldo",
          clubId: "real-madrid",
          startYear: 2009,
          endYear: 2018,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "pc-3",
          playerId: "cristiano-ronaldo",
          clubId: "juventus",
          startYear: 2018,
          endYear: 2021,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "angel-di-maria",
      slug: "angel-di-maria",
      fullName: "Ángel Fabián Di María",
      displayName: "Angel Di Maria",
      nationalityId: "argentina",
      nationality: {
        id: "argentina",
        name: "Argentina",
        code: "AR",
        flagEmoji: "🇦🇷",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      preferredFoot: "Left",
      positionCategory: "Forward",
      isRetired: false,
      currentClubId: "benfica",
      trophiesWon: ["WORLD_CUP", "CHAMPIONS_LEAGUE"],
      clubHistory: [
        {
          id: "pc-4",
          playerId: "angel-di-maria",
          clubId: "real-madrid",
          startYear: 2010,
          endYear: 2014,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "pc-5",
          playerId: "angel-di-maria",
          clubId: "manchester-united",
          startYear: 2014,
          endYear: 2015,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "karim-benzema",
      slug: "karim-benzema",
      fullName: "Karim Benzema",
      displayName: "Karim Benzema",
      nationalityId: "france",
      nationality: {
        id: "france",
        name: "France",
        code: "FR",
        flagEmoji: "🇫🇷",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      preferredFoot: "Right",
      positionCategory: "Forward",
      isRetired: false,
      currentClubId: "al-ittihad",
      trophiesWon: ["BALLON_DOR", "CHAMPIONS_LEAGUE"],
      clubHistory: [
        {
          id: "pc-6",
          playerId: "karim-benzema",
          clubId: "real-madrid",
          startYear: 2009,
          endYear: 2023,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const repo = new InMemoryPlayerRepository(dummyPlayers);
  const service = new TicTacToeQueryService(repo);

  it("finds players who played for both Real Madrid and Manchester United", async () => {
    const dualClubPlayers = await service.findPlayersWhoPlayedForBothClubs(
      "real-madrid",
      "manchester-united"
    );

    expect(dualClubPlayers).toHaveLength(2);
    const ids = dualClubPlayers.map((p) => p.playerId);
    expect(ids).toContain("cristiano-ronaldo");
    expect(ids).toContain("angel-di-maria");
    expect(ids).not.toContain("karim-benzema");
  });

  it("finds players by Club and Nationality criteria", async () => {
    const argentinianRealMadrid = await service.findPlayersByClubAndNationality(
      "real-madrid",
      "argentina"
    );

    expect(argentinianRealMadrid).toHaveLength(1);
    expect(argentinianRealMadrid[0].playerId).toBe("angel-di-maria");
  });

  it("validates player eligibility against cell criteria", async () => {
    // Valid move: CR7 for Real Madrid + Juventus
    const valid = await service.validatePlayerForCell("cristiano-ronaldo", {
      clubIdA: "real-madrid",
      clubIdB: "juventus",
    });
    expect(valid.isValid).toBe(true);

    // Invalid move: Benzema for Manchester United
    const invalid = await service.validatePlayerForCell("karim-benzema", {
      clubIdA: "real-madrid",
      clubIdB: "manchester-united",
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.code).toBe("PLAYER_NOT_AT_CLUB");
    expect(invalid.reason).toMatch(/did not play for|oynamadı/i);
  });
});
