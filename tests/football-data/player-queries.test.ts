import { describe, expect, it } from "vitest";
import {
  InMemoryPlayerRepository,
  PlayerQueryService,
  SeededRandomSource,
} from "../../features/football-data";
import type { Player } from "../../features/football-data";

describe("PlayerQueryService & Repository Operations", () => {
  const dummyPlayers: Player[] = [
    {
      id: "lionel-messi",
      slug: "lionel-messi",
      fullName: "Lionel Andrés Messi",
      displayName: "Lionel Messi",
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
      specificPosition: "Right Winger",
      marketValueEur: 30_000_000,
      isRetired: false,
      currentClubId: "inter-miami",
      trophiesWon: ["BALLON_DOR", "WORLD_CUP"],
      clubHistory: [
        {
          id: "pc-1",
          playerId: "lionel-messi",
          clubId: "barcelona",
          startYear: 2004,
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
      specificPosition: "Centre-Forward",
      marketValueEur: 15_000_000,
      isRetired: false,
      currentClubId: "al-nassr",
      trophiesWon: ["BALLON_DOR", "EURO"],
      clubHistory: [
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
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "luka-modric",
      slug: "luka-modric",
      fullName: "Luka Modrić",
      displayName: "Luka Modric",
      nationalityId: "croatia",
      nationality: {
        id: "croatia",
        name: "Croatia",
        code: "HR",
        flagEmoji: "🇭🇷",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      preferredFoot: "Both",
      positionCategory: "Midfielder",
      specificPosition: "Central Midfield",
      marketValueEur: 8_000_000,
      isRetired: false,
      currentClubId: "real-madrid",
      trophiesWon: ["BALLON_DOR", "CHAMPIONS_LEAGUE"],
      clubHistory: [
        {
          id: "pc-3",
          playerId: "luka-modric",
          clubId: "real-madrid",
          startYear: 2012,
          isCurrent: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const repo = new InMemoryPlayerRepository(
    dummyPlayers,
    [],
    [],
    new SeededRandomSource(123)
  );
  const service = new PlayerQueryService(repo);

  it("retrieves player by id and slug", async () => {
    const messiById = await service.getPlayerById("lionel-messi");
    expect(messiById?.id).toBe("lionel-messi");

    const messiBySlug = await service.getPlayerBySlug("lionel-messi");
    expect(messiBySlug?.displayName).toBe("Lionel Messi");

    const unknown = await service.getPlayerById("unknown-player-id");
    expect(unknown).toBeNull();
  });

  it("filters players by position and nationality", async () => {
    const midfielders = await service.searchPlayers("", {
      positionCategory: "Midfielder",
    });
    expect(midfielders).toHaveLength(1);
    expect(midfielders[0].player.id).toBe("luka-modric");

    const argentinians = await service.getPlayersByNationality("argentina");
    expect(argentinians).toHaveLength(1);
    expect(argentinians[0].id).toBe("lionel-messi");
  });

  it("selects random players deterministically using SeededRandomSource", async () => {
    const randomOne = await service.getRandomPlayers({ count: 1 });
    expect(randomOne).toHaveLength(1);

    const forwards = await service.getRandomPlayers({
      positionCategory: "Forward",
      count: 2,
    });
    expect(forwards).toHaveLength(2);
    expect(forwards.every((p) => p.positionCategory === "Forward")).toBe(true);
  });
});
