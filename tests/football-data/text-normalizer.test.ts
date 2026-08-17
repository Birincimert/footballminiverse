import { describe, expect, it } from "vitest";
import type { Player } from "../../features/football-data";
import {
  calculatePlayerMatchRank,
  extractSearchTokens,
  normalizeSearchText,
} from "../../features/football-data";

describe("Search Text Normalizer & Ranking Engine", () => {
  it("normalizes diacritics and special characters correctly", () => {
    expect(normalizeSearchText("Kylian Mbappé")).toBe("kylian mbappe");
    expect(normalizeSearchText("Raphaël Varane")).toBe("raphael varane");
    expect(normalizeSearchText("Mesut Özil")).toBe("mesut ozil");
    expect(normalizeSearchText("Arda Güler")).toBe("arda guler");
    expect(normalizeSearchText("Luka Modrić")).toBe("luka modric");
    expect(normalizeSearchText("İlkay Gündoğan")).toBe("ilkay gundogan");
  });

  it("extracts tokens cleanly from player names", () => {
    const tokens = extractSearchTokens("Raphaël Varane");
    expect(tokens).toEqual(["raphael", "varane"]);

    const hyphenTokens = extractSearchTokens("Alex-Oxlade Chamberlain");
    expect(hyphenTokens).toEqual(["alex", "oxlade", "chamberlain"]);
  });

  const samplePlayer: Player = {
    id: "raphael-varane",
    slug: "raphael-varane",
    fullName: "Raphaël Varane",
    displayName: "Raphaël Varane",
    knownAs: "Varane",
    nationalityId: "france",
    preferredFoot: "Right",
    positionCategory: "Defender",
    specificPosition: "Centre-Back",
    isRetired: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("ranks exact matches with Rank 1", () => {
    const match = calculatePlayerMatchRank(samplePlayer, "Raphaël Varane");
    expect(match).not.toBeNull();
    expect(match?.rank).toBe(1);
    expect(match?.score).toBe(1.0);

    const matchNormalized = calculatePlayerMatchRank(samplePlayer, "raphael varane");
    expect(matchNormalized?.rank).toBe(1);

    const matchKnownAs = calculatePlayerMatchRank(samplePlayer, "varane");
    expect(matchKnownAs?.rank).toBe(1);
  });

  it("ranks prefix matches with Rank 2", () => {
    const match = calculatePlayerMatchRank(samplePlayer, "raph");
    expect(match).not.toBeNull();
    expect(match?.rank).toBe(2);
    expect(match?.score).toBe(0.85);
  });

  it("ranks token prefix matches with Rank 3", () => {
    const match = calculatePlayerMatchRank(samplePlayer, "var");
    expect(match).not.toBeNull();
    expect(match?.rank).toBe(3);
    expect(match?.score).toBe(0.70);
  });

  it("ranks substring matches with Rank 4", () => {
    const match = calculatePlayerMatchRank(samplePlayer, "pha");
    expect(match).not.toBeNull();
    expect(match?.rank).toBe(4);
    expect(match?.score).toBe(0.50);
  });

  it("returns null for non-matching queries", () => {
    const match = calculatePlayerMatchRank(samplePlayer, "messi");
    expect(match).toBeNull();
  });
});
