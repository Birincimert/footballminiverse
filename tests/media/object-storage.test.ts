import { describe, expect, it } from "vitest";
import {
  R2AssetStorage,
  createAssetStorageFromEnv,
} from "../../features/media";
import { mediaService } from "../../features/football-data";

describe("Phase 4, 5 & 15: Object Storage & Media Infrastructure", () => {
  it("1. Generates deterministic R2 object storage keys", () => {
    const storage = new R2AssetStorage({
      accountId: "mock-account-id",
      bucketName: "footballminiverse-media",
      publicUrlPrefix: "https://media.footballminiverse.com",
    });

    const playerKey = "football/players/p-12345/256.webp";
    const clubKey = "football/clubs/c-999/logo-256.webp";
    const compKey = "football/competitions/comp-1/logo-256.webp";
    const countryKey = "football/countries/FR/flag-128.webp";

    expect(storage.getUrl(playerKey)).toBe("https://media.footballminiverse.com/football/players/p-12345/256.webp");
    expect(storage.getUrl(clubKey)).toBe("https://media.footballminiverse.com/football/clubs/c-999/logo-256.webp");
    expect(storage.getUrl(compKey)).toBe("https://media.footballminiverse.com/football/competitions/comp-1/logo-256.webp");
    expect(storage.getUrl(countryKey)).toBe("https://media.footballminiverse.com/football/countries/FR/flag-128.webp");
  });

  it("2. Resolves storage factory gracefully between R2 and local filesystem", () => {
    const defaultStorage = createAssetStorageFromEnv();
    expect(defaultStorage).toBeDefined();
    expect(typeof defaultStorage.getUrl).toBe("function");
    expect(typeof defaultStorage.save).toBe("function");
  });

  it("3. MediaService produces deterministic high-contrast fallback graphics", () => {
    const playerFallback = mediaService.resolveAssetUrl(null, { fallbackInitial: "LM" });
    expect(playerFallback).toContain("data:image/svg+xml;utf8,");
    expect(playerFallback).toContain("LM");

    const clubFallback = mediaService.getClubFallbackSvg("Real Madrid");
    expect(clubFallback).toContain("data:image/svg+xml;utf8,");
    expect(clubFallback).toContain("RM");

    const compFallback = mediaService.getCompetitionFallbackSvg("Premier League");
    expect(compFallback).toContain("data:image/svg+xml;utf8,");
    expect(compFallback).toContain("PL");
  });

  it("4. Enforces zero-risk legal media policy strictly", () => {
    const cc0Asset = mediaService.createMediaAsset({
      entityType: "PLAYER",
      entityId: "123",
      assetType: "PLAYER_AVATAR",
      url: "https://media.footballminiverse.com/football/players/123/256.webp",
      provider: "openverse",
      licenseType: "CREATIVE_COMMONS",
      isApprovedForProduction: true,
    });
    expect(mediaService.isAssetProductionEligible(cc0Asset)).toBe(true);

    const unapprovedAsset = mediaService.createMediaAsset({
      entityType: "PLAYER",
      entityId: "456",
      assetType: "PLAYER_AVATAR",
      url: "https://example.com/unverified.jpg",
      provider: "web-scrape",
      licenseType: "EDITORIAL",
      isApprovedForProduction: false,
    });
    expect(mediaService.isAssetProductionEligible(unapprovedAsset)).toBe(false);
  });

  it("5. MediaResolver returns normalized ResolvedMediaAsset DTO", async () => {
    const { MediaResolver } = await import("../../features/media");
    const resolver = new MediaResolver();

    const resolvedPlayer = await resolver.resolveAsset("PLAYER", "p-999", "PLAYER_PORTRAIT", { initial: "CR" });
    expect(resolvedPlayer).toBeDefined();
    expect(resolvedPlayer.entityType).toBe("PLAYER");
    expect(resolvedPlayer.entityId).toBe("p-999");
    expect(resolvedPlayer.source).toBe("fallback");
    expect(resolvedPlayer.isVerified).toBe(false);
    expect(resolvedPlayer.url).toContain("data:image/svg+xml");

    const resolvedClub = await resolver.resolveAsset("CLUB", "c-100", "CLUB_LOGO", { initial: "ARS" });
    expect(resolvedClub.source).toBe("fallback");
    expect(resolvedClub.url).toContain("data:image/svg+xml");
  });
});

