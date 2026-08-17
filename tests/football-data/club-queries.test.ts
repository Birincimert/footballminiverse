import { describe, expect, it } from "vitest";
import { ClubQueryService } from "../../features/football-data";
import type { Club, IClubRepository, Player } from "../../features/football-data";

class MockClubRepository implements IClubRepository {
  private clubs: Club[] = [
    {
      id: "real-madrid",
      name: "Real Madrid CF",
      shortName: "Real Madrid",
      countryId: "spain",
      domesticCompetitionId: "la-liga",
      totalMarketValue: 1_000_000_000,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "galatasaray",
      name: "Galatasaray SK",
      shortName: "Galatasaray",
      countryId: "turkey",
      domesticCompetitionId: "super-lig",
      totalMarketValue: 200_000_000,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  async getById(id: string): Promise<Club | null> {
    return this.clubs.find((c) => c.id === id) || null;
  }
  async search(query: string): Promise<Club[]> {
    const q = query.toLowerCase();
    return this.clubs.filter((c) => c.name.toLowerCase().includes(q));
  }
  async getByCountry(countryId: string): Promise<Club[]> {
    return this.clubs.filter((c) => c.countryId === countryId);
  }
  async getByCompetition(competitionId: string): Promise<Club[]> {
    return this.clubs.filter((c) => c.domesticCompetitionId === competitionId);
  }
  async getRandomClubs(count: number = 1): Promise<Club[]> {
    return this.clubs.slice(0, count);
  }
  async getAll(): Promise<Club[]> {
    return this.clubs;
  }
  async count(): Promise<number> {
    return this.clubs.length;
  }
}

describe("ClubQueryService", () => {
  const repo = new MockClubRepository();
  const service = new ClubQueryService(repo);

  it("retrieves club by id", async () => {
    const club = await service.getClubById("real-madrid");
    expect(club?.id).toBe("real-madrid");
    expect(club?.name).toBe("Real Madrid CF");
  });

  it("searches clubs by query string", async () => {
    const results = await service.searchClubs("galatasaray");
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("galatasaray");
  });

  it("filters clubs by country and competition", async () => {
    const turkishClubs = await service.getClubsByCountry("turkey");
    expect(turkishClubs).toHaveLength(1);
    expect(turkishClubs[0].id).toBe("galatasaray");

    const laLigaClubs = await service.getClubsByCompetition("la-liga");
    expect(laLigaClubs).toHaveLength(1);
    expect(laLigaClubs[0].id).toBe("real-madrid");
  });
});
