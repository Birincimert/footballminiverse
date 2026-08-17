import { describe, expect, it } from "vitest";
import type { Player } from "../../features/football-data";
import {
  GetEligiblePlayersUseCase,
  InMemoryPlayerRepository,
  mediaService,
  SearchPlayersUseCase,
} from "../../features/football-data";

describe("Football Data Repository & Use Cases", () => {
  const players: Player[] = [
    {
      id: "lionel-messi",
      slug: "lionel-messi",
      fullName: "Lionel Andrés Messi",
      displayName: "Lionel Messi",
      knownAs: "Messi",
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
      isRetired: false,
      trophiesWon: ["BALLON_DOR", "WORLD_CUP", "CHAMPIONS_LEAGUE"],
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
        {
          id: "pc-2",
          playerId: "lionel-messi",
          clubId: "inter-miami",
          startYear: 2023,
          isCurrent: true,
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
      knownAs: "CR7",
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
      isRetired: false,
      trophiesWon: ["BALLON_DOR", "CHAMPIONS_LEAGUE", "EURO"],
      clubHistory: [
        {
          id: "pc-3",
          playerId: "cristiano-ronaldo",
          clubId: "real-madrid",
          startYear: 2009,
          endYear: 2018,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "pc-4",
          playerId: "cristiano-ronaldo",
          clubId: "manchester-united",
          startYear: 2003,
          endYear: 2009,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "raphael-varane",
      slug: "raphael-varane",
      fullName: "Raphaël Varane",
      displayName: "Raphaël Varane",
      knownAs: "Varane",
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
      positionCategory: "Defender",
      specificPosition: "Centre-Back",
      isRetired: true,
      trophiesWon: ["WORLD_CUP", "CHAMPIONS_LEAGUE"],
      clubHistory: [
        {
          id: "pc-5",
          playerId: "raphael-varane",
          clubId: "real-madrid",
          startYear: 2011,
          endYear: 2021,
          isCurrent: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const repo = new InMemoryPlayerRepository(players);
  const searchUseCase = new SearchPlayersUseCase(repo);
  const eligibleUseCase = new GetEligiblePlayersUseCase(repo);

  it("searches players by full name, token prefix, and diacritics", async () => {
    const resultsExact = await searchUseCase.execute("Lionel Messi");
    expect(resultsExact).toHaveLength(1);
    expect(resultsExact[0].player.id).toBe("lionel-messi");
    expect(resultsExact[0].matchRank).toBe(1);

    const resultsDiacritic = await searchUseCase.execute("Raphael Varane");
    expect(resultsDiacritic).toHaveLength(1);
    expect(resultsDiacritic[0].player.id).toBe("raphael-varane");

    const resultsToken = await searchUseCase.execute("var");
    expect(resultsToken).toHaveLength(1);
    expect(resultsToken[0].player.id).toBe("raphael-varane");
    expect(resultsToken[0].matchRank).toBe(3);
  });

  it("queries eligible players by club, nationality, and trophy criteria", async () => {
    const realMadridPlayers = await eligibleUseCase.execute({
      clubIds: ["real-madrid"],
    });
    expect(realMadridPlayers.map((p) => p.id)).toContain("cristiano-ronaldo");
    expect(realMadridPlayers.map((p) => p.id)).toContain("raphael-varane");
    expect(realMadridPlayers.map((p) => p.id)).not.toContain("lionel-messi");

    const ballonDorWinners = await eligibleUseCase.execute({
      trophiesWon: ["BALLON_DOR"],
    });
    expect(ballonDorWinners.map((p) => p.id)).toEqual(
      expect.arrayContaining(["lionel-messi", "cristiano-ronaldo"])
    );
  });

  it("resolves media asset production eligibility and fallback placeholder", () => {
    const validAsset = mediaService.createMediaAsset({
      entityType: "PLAYER",
      entityId: "lionel-messi",
      assetType: "PLAYER_AVATAR",
      url: "https://assets.footballminiverse.com/players/messi.png",
      provider: "internal",
      licenseType: "INTERNAL_ASSET",
      isApprovedForProduction: true,
    });

    expect(mediaService.isAssetProductionEligible(validAsset)).toBe(true);
    expect(mediaService.resolveAssetUrl(validAsset)).toBe("https://assets.footballminiverse.com/players/messi.png");

    const unapprovedAsset = mediaService.createMediaAsset({
      entityType: "PLAYER",
      entityId: "unknown-player",
      assetType: "PLAYER_AVATAR",
      url: "https://unlicensed-source.com/img.jpg",
      provider: "unlicensed",
      licenseType: "EDITORIAL",
      isApprovedForProduction: false,
    });

    const fallbackUrl = mediaService.resolveAssetUrl(unapprovedAsset, { fallbackInitial: "LM" });
    expect(fallbackUrl).toContain("data:image/svg+xml");
    expect(fallbackUrl).toContain("LM");
  });
});
