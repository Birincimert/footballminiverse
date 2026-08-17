import { describe, expect, it } from "vitest";
import {
  DefaultRandomSource,
  InMemoryPlayerRepository,
  SeededRandomSource,
} from "../../features/football-data";
import type { Player } from "../../features/football-data";

describe("Random Selection & RandomSource Abstraction", () => {
  it("produces deterministic output with SeededRandomSource", () => {
    const rng1 = new SeededRandomSource(999);
    const rng2 = new SeededRandomSource(999);

    const values1 = [rng1.next(), rng1.next(), rng1.nextInt(1, 100)];
    const values2 = [rng2.next(), rng2.next(), rng2.nextInt(1, 100)];

    expect(values1).toEqual(values2);
  });

  it("shuffles items and picks elements safely", () => {
    const rng = new DefaultRandomSource();
    const items = [1, 2, 3, 4, 5];
    const picked = rng.pickOne(items);
    expect(items).toContain(picked);

    const emptyPicked = rng.pickOne([]);
    expect(emptyPicked).toBeUndefined();

    const shuffled = rng.shuffle(items);
    expect(shuffled).toHaveLength(5);
    expect(shuffled.sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("samples random players from in-memory repository", async () => {
    const players: Player[] = [
      {
        id: "p-1",
        slug: "p-1",
        fullName: "Player One",
        displayName: "P. One",
        nationalityId: "spain",
        preferredFoot: "Right",
        positionCategory: "Forward",
        isRetired: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "p-2",
        slug: "p-2",
        fullName: "Player Two",
        displayName: "P. Two",
        nationalityId: "france",
        preferredFoot: "Left",
        positionCategory: "Defender",
        isRetired: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const repo = new InMemoryPlayerRepository(players, [], [], new SeededRandomSource(42));
    const randomOne = await repo.getRandomPlayers({ count: 1 });
    expect(randomOne).toHaveLength(1);

    const filtered = await repo.getRandomPlayers({ nationalityId: "france" });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("p-2");
  });
});
