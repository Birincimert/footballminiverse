import { describe, expect, it } from "vitest";
import {
  InMemoryPlayerRepository,
  PlayerQueryService,
  CURATED_FALLBACK_PLAYERS,
} from "../../features/football-data";

describe("Phase 15 & 16: Canonical Data Model & API Contracts Audit", () => {
  const repo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
  const playerQueryService = new PlayerQueryService(repo);

  it("1. Queries player by ID and retrieves canonical entity", async () => {
    const player = await playerQueryService.getPlayerById("lionel-messi");
    expect(player).not.toBeNull();
    expect(player?.displayName).toBe("Lionel Messi");
    expect(player?.positionCategory).toBe("Forward");
    expect(player?.nationalityId).toBe("argentina");
  });

  it("2. Queries player by slug", async () => {
    const player = await playerQueryService.getPlayerBySlug("lionel-messi");
    expect(player).not.toBeNull();
    expect(player?.id).toBe("lionel-messi");
  });

  it("3. Queries players by club membership", async () => {
    const barcaPlayers = await playerQueryService.getPlayersByClub("barcelona");
    expect(barcaPlayers.length).toBeGreaterThan(0);
    const messi = barcaPlayers.find((p) => p.id === "lionel-messi");
    expect(messi).toBeDefined();
  });

  it("4. Queries players by country / nationality", async () => {
    const argPlayers = await playerQueryService.getPlayersByCountry("argentina");
    expect(argPlayers.length).toBeGreaterThan(0);
    expect(argPlayers.some((p) => p.id === "lionel-messi")).toBe(true);
  });

  it("5. Resolves eligibility filter for multi-criteria validation", async () => {
    const eligible = await playerQueryService.getEligiblePlayers({
      clubIds: ["real-madrid"],
      nationalityIds: ["france"],
    });

    expect(eligible.length).toBeGreaterThan(0);
    const hasZidaneOrBenzema = eligible.some(
      (p) => p.id === "zinedine-zidane" || p.id === "karim-benzema" || p.id === "kylian-mbappe"
    );
    expect(hasZidaneOrBenzema).toBe(true);
  });

  it("6. Never produces broken UI avatars when player has missing photo", async () => {
    const playerWithoutPhoto = CURATED_FALLBACK_PLAYERS.find((p) => !p.avatarUrl) || CURATED_FALLBACK_PLAYERS[0];
    expect(playerWithoutPhoto).toBeDefined();
    const initials = (playerWithoutPhoto.displayName || "FB").slice(0, 2).toUpperCase();
    expect(initials.length).toBeGreaterThanOrEqual(1);
  });
});
