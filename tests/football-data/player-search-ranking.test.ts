import { describe, expect, it } from "vitest";
import type { Player } from "../../features/football-data";
import { InMemoryPlayerRepository } from "../../features/football-data";
import { db } from "../../server/db/client";
import { PrismaPlayerRepository } from "../../features/football-data/infrastructure/persistence/prisma-player-repository";
import { FootballPlayerSearchService } from "../../features/football-data/application/player-search-service";

describe("Phase 3 & 15: Player Search Deterministic Relevance Ranking Engine", () => {
  const sampleDataset: Player[] = [
    {
      id: "lionel-messi",
      slug: "lionel-messi",
      firstName: "Lionel",
      lastName: "Messi",
      fullName: "Lionel Andrés Messi Cuccittini",
      displayName: "Lionel Messi",
      knownAs: "Messi",
      nationalityId: "argentina",
      preferredFoot: "Left",
      positionCategory: "Forward",
      specificPosition: "Right Winger",
      marketValueEur: 30000000,
      isRetired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "marco-reus",
      slug: "marco-reus",
      firstName: "Marco",
      lastName: "Reus",
      fullName: "Marco Reus",
      displayName: "Marco Reus",
      knownAs: "Reus",
      nationalityId: "germany",
      preferredFoot: "Right",
      positionCategory: "Forward",
      specificPosition: "Left Winger",
      marketValueEur: 5000000,
      isRetired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "sergio-reguilon",
      slug: "sergio-reguilon",
      firstName: "Sergio",
      lastName: "Reguilón",
      fullName: "Sergio Reguilón Rodríguez",
      displayName: "Sergio Reguilón",
      knownAs: "Reguilón",
      nationalityId: "spain",
      preferredFoot: "Left",
      positionCategory: "Defender",
      specificPosition: "Left-Back",
      marketValueEur: 10000000,
      isRetired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "ante-rebic",
      slug: "ante-rebic",
      firstName: "Ante",
      lastName: "Rebić",
      fullName: "Ante Rebić",
      displayName: "Ante Rebić",
      nationalityId: "croatia",
      preferredFoot: "Right",
      positionCategory: "Forward",
      specificPosition: "Second Striker",
      marketValueEur: 2500000,
      isRetired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "raphael-varane",
      slug: "raphael-varane",
      firstName: "Raphaël",
      lastName: "Varane",
      fullName: "Raphaël Xavier Varane",
      displayName: "Raphaël Varane",
      knownAs: "Varane",
      nationalityId: "france",
      preferredFoot: "Right",
      positionCategory: "Defender",
      specificPosition: "Centre-Back",
      marketValueEur: 15000000,
      isRetired: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "arda-guler",
      slug: "arda-guler",
      firstName: "Arda",
      lastName: "Güler",
      fullName: "Arda Güler",
      displayName: "Arda Güler",
      nationalityId: "turkey",
      preferredFoot: "Left",
      positionCategory: "Midfielder",
      specificPosition: "Attacking Midfield",
      marketValueEur: 45000000,
      isRetired: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "4257",
      slug: "samuel-eto-o",
      firstName: "Samuel",
      lastName: "Eto'o",
      fullName: "Samuel Eto'o Fils",
      displayName: "Samuel Eto'o",
      knownAs: "Eto'o",
      nationalityId: "cameroon",
      preferredFoot: "Right",
      positionCategory: "Forward",
      specificPosition: "Centre-Forward",
      marketValueEur: null,
      isRetired: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const repo = new InMemoryPlayerRepository(sampleDataset);

  it("1. Ranks prefix matches strictly higher than substring matches for 're'", async () => {
    const results = await repo.search("re", { limit: 10 });
    expect(results.length).toBeGreaterThan(0);

    const playerNames = results.map((r) => r.player.displayName);

    // Marco Reus, Sergio Reguilón, Ante Rebić must rank BEFORE Lionel Messi
    const reusIdx = playerNames.indexOf("Marco Reus");
    const reguilonIdx = playerNames.indexOf("Sergio Reguilón");
    const rebicIdx = playerNames.indexOf("Ante Rebić");
    const messiIdx = playerNames.indexOf("Lionel Messi");

    expect(reusIdx).toBeGreaterThanOrEqual(0);
    expect(reguilonIdx).toBeGreaterThanOrEqual(0);
    expect(rebicIdx).toBeGreaterThanOrEqual(0);

    // If Messi appears at all via 'Andrés', he must be strictly after all prefix matches
    if (messiIdx !== -1) {
      expect(reusIdx).toBeLessThan(messiIdx);
      expect(reguilonIdx).toBeLessThan(messiIdx);
      expect(rebicIdx).toBeLessThan(messiIdx);
    }
  });

  it("2. Exact full-name matches receive Rank 1", async () => {
    const results = await repo.search("Lionel Messi");
    expect(results[0]?.player.displayName).toBe("Lionel Messi");
    expect(results[0]?.matchRank).toBe(1);
    expect(results[0]?.relevanceScore).toBe(1.0);
  });

  it("3. Exact knownAs matches receive Rank 1", async () => {
    const results = await repo.search("Messi");
    expect(results[0]?.player.displayName).toBe("Lionel Messi");
    expect(results[0]?.matchRank).toBe(1);
  });

  it("4. Turkish and Unicode normalization correctly matches accents and dotless 'i'", async () => {
    // Turkish 'arda guler' should match 'Arda Güler'
    const gulerResults = await repo.search("arda guler");
    expect(gulerResults[0]?.player.displayName).toBe("Arda Güler");
    expect(gulerResults[0]?.matchRank).toBe(1);

    // 'varane' matches 'Raphaël Varane'
    const varaneResults = await repo.search("varane");
    expect(varaneResults[0]?.player.displayName).toBe("Raphaël Varane");
    expect(varaneResults[0]?.matchRank).toBe(1);

    // 'rebic' matches 'Ante Rebić'
    const rebicResults = await repo.search("rebic");
    expect(rebicResults[0]?.player.displayName).toBe("Ante Rebić");
    expect(rebicResults[0]?.matchRank).toBe(1);

    // Apostrophe and apostrophe-free variants match "Samuel Eto'o" at Rank 1
    for (const query of ["Samuel Eto'o", "Eto'o", "Etoo", "Eto’o", "samuel etoo"]) {
      const etooRes = await repo.search(query);
      expect(etooRes[0]?.player.displayName).toBe("Samuel Eto'o");
      expect(etooRes[0]?.matchRank).toBe(1);
    }
  });

  it("5. Pagination and limits operate deterministically", async () => {
    const page1 = await repo.search("re", { limit: 2, offset: 0 });
    const page2 = await repo.search("re", { limit: 2, offset: 2 });

    expect(page1.length).toBeLessThanOrEqual(2);
    if (page1.length > 0 && page2.length > 0) {
      expect(page1[0].player.id).not.toBe(page2[0].player.id);
    }
  });

  it("6. Rejects completely irrelevant search terms", async () => {
    const results = await repo.search("zyxwvu999");
    expect(results.length).toBe(0);
  });

  it("7. Filters by position and retirement status correctly", async () => {
    const defenders = await repo.search("re", { positionCategory: "Defender" });
    for (const r of defenders) {
      expect(r.player.positionCategory).toBe("Defender");
    }

    const retiredOnly = await repo.search("varane", { isRetired: true });
    expect(retiredOnly.length).toBe(1);
    expect(retiredOnly[0].player.displayName).toBe("Raphaël Varane");

    const activeOnly = await repo.search("varane", { isRetired: false });
    expect(activeOnly.length).toBe(0);
  });

  describe("Live PostgreSQL 50k Dataset Authoritative Search Ranking", () => {
    const liveRepo = new PrismaPlayerRepository(db);
    const liveSearchService = new FootballPlayerSearchService(liveRepo);

    it("1. 'messi' ranks Lionel Messi at top rank", async () => {
      const results = await liveSearchService.searchDto("messi", { limit: 5 });
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].displayName).toBe("Lionel Messi");
      expect(results[0].matchRank).toBe(1);
    });

    it("2. 're' returns prefix matches outranking unrelated substring matches", async () => {
      const results = await liveSearchService.searchDto("re", { limit: 10 });
      expect(results.length).toBeGreaterThan(0);
      // Top result must be a prefix match (e.g. Reece James, Renato Sanches, etc.)
      const topName = results[0].displayName;
      const normalizedTop = topName.toLowerCase();
      const isPrefix = normalizedTop.startsWith("re") || topName.split(" ").some((token: string) => token.toLowerCase().startsWith("re"));
      expect(isPrefix).toBe(true);
    });

    it("3. 'guler' / 'güler' resolves Arda Güler correctly with Turkish diacritics", async () => {
      const guler1 = await liveSearchService.searchDto("guler", { limit: 5 });
      expect(guler1.length).toBeGreaterThan(0);
      expect(guler1[0].displayName).toBe("Arda Güler");

      const guler2 = await liveSearchService.searchDto("güler", { limit: 5 });
      expect(guler2.length).toBeGreaterThan(0);
      expect(guler2[0].displayName).toBe("Arda Güler");
    });

    it("4. 'mbappe' resolves Kylian Mbappé", async () => {
      const results = await liveSearchService.searchDto("mbappe", { limit: 5 });
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].displayName).toBe("Kylian Mbappé");
    });

    it("5. Single-character and empty query behavior is safe", async () => {
      const emptyRes = await liveSearchService.searchDto("", { limit: 5 });
      expect(emptyRes.length).toBe(5);

      const singleChar = await liveSearchService.searchDto("m", { limit: 5 });
      expect(singleChar.length).toBeGreaterThan(0);
    });
  });
});
