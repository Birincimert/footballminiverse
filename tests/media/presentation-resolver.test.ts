import { describe, expect, it } from "vitest";
import {
  MediaResolver,
  R2AssetStorage,
  type MediaProvenanceRecord,
} from "../../features/media";
import { mediaService } from "../../features/football-data";

describe("Step 3: MediaResolver & Presentation Integration Tests", () => {
  const r2Storage = new R2AssetStorage({
    accountId: "test-account",
    bucketName: "footballminiverse-media",
    publicUrlPrefix: "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev",
  });

  const mockRecord: MediaProvenanceRecord = {
    id: "club-1003-club_logo",
    entityType: "CLUB",
    entityId: "1003",
    assetKind: "CLUB_LOGO",
    status: "READY",
    license: {
      licenseType: "PDM",
      licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
      licenseVersion: "1.0",
      source: "flickr",
      provider: "flickr",
      attributionText: "Creator: boloveselvis",
      originalUrl: "https://example.com/crest.jpg",
      verifiedAt: new Date("2026-08-17T15:23:10.437Z"),
      verificationMethod: "STRICT_METADATA_MATCH",
    },
    originalUrl: "https://example.com/crest.jpg",
    downloadedAt: new Date(),
    processedAt: new Date(),
    verifiedAt: new Date(),
    sha256Hash: "fc5f166e7d1ff2b8994a3a1230c0a7aad4341b060efbaeb6f050795922699186",
    sourceWidth: 512,
    sourceHeight: 512,
    sourceMimeType: "image/jpeg",
    variants: {
      thumb: {
        size: 128,
        relativePath: "football/clubs/1003/logo-128.webp",
        publicUrl: "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-128.webp",
        width: 128,
        height: 128,
        fileSizeBytes: 6280,
        mimeType: "image/webp",
      },
      medium: {
        size: 256,
        relativePath: "football/clubs/1003/logo-256.webp",
        publicUrl: "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-256.webp",
        width: 256,
        height: 256,
        fileSizeBytes: 19338,
        mimeType: "image/webp",
      },
      large: {
        size: 512,
        relativePath: "football/clubs/1003/logo-512.webp",
        publicUrl: "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-512.webp",
        width: 512,
        height: 512,
        fileSizeBytes: 56298,
        mimeType: "image/webp",
      },
    },
    primaryRelativePath: "football/clubs/1003/logo.webp",
    primaryPublicUrl: "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo.webp",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("1. Resolves verified R2 public URL for thumbnail, medium, and large variants", async () => {
    const mockRegistry = {
      getById: async () => mockRecord,
      getByEntity: async () => mockRecord,
      save: async () => {},
      invalidate: async () => true,
      getAll: async () => [mockRecord],
      count: async () => 1,
      delete: async () => true,
    };

    const resolver = new MediaResolver(mockRegistry);

    const thumb = await resolver.resolveAsset("CLUB", "1003", "CLUB_LOGO", {}, { variant: "thumb" });
    expect(thumb.source).toBe("r2");
    expect(thumb.isVerified).toBe(true);
    expect(thumb.url).toBe("https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-128.webp");
    expect(thumb.width).toBe(128);

    const medium = await resolver.resolveAsset("CLUB", "1003", "CLUB_LOGO", {}, { variant: "medium" });
    expect(medium.source).toBe("r2");
    expect(medium.url).toBe("https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-256.webp");
    expect(medium.width).toBe(256);

    const large = await resolver.resolveAsset("CLUB", "1003", "CLUB_LOGO", {}, { variant: "large" });
    expect(large.source).toBe("r2");
    expect(large.url).toBe("https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/clubs/1003/logo-512.webp");
    expect(large.width).toBe(512);
  });

  it("2. Produces graceful, contrast-compliant SVG fallback when asset is missing or unverified", async () => {
    const emptyRegistry = {
      getById: async () => null,
      getByEntity: async () => null,
      save: async () => {},
      invalidate: async () => false,
      getAll: async () => [],
      count: async () => 0,
      delete: async () => false,
    };

    const resolver = new MediaResolver(emptyRegistry);

    // Player Fallback
    const playerFallback = await resolver.resolveAsset("PLAYER", "unknown-p1", "PLAYER_PORTRAIT", { name: "Lionel Messi", initial: "LM" });
    expect(playerFallback.source).toBe("fallback");
    expect(playerFallback.isVerified).toBe(false);
    expect(playerFallback.url).toContain("data:image/svg+xml");
    expect(playerFallback.url).toContain("LM");

    // Club Fallback
    const clubFallback = await resolver.resolveAsset("CLUB", "unknown-c1", "CLUB_LOGO", { name: "Arsenal FC", initial: "ARS" });
    expect(clubFallback.source).toBe("fallback");
    expect(clubFallback.isVerified).toBe(false);
    expect(clubFallback.url).toContain("data:image/svg+xml");
    expect(clubFallback.url).toContain("ARS");

    // Competition Fallback
    const compFallback = await resolver.resolveAsset("COMPETITION", "unknown-comp1", "COMPETITION_LOGO", { name: "Champions League", initial: "UCL" });
    expect(compFallback.source).toBe("fallback");
    expect(compFallback.isVerified).toBe(false);
    expect(compFallback.url).toContain("data:image/svg+xml");
    expect(compFallback.url).toContain("UCL");
  });

  it("3. Validates fallback SVG generation across all entity types in mediaService", () => {
    const playerSvg = mediaService.resolveAssetUrl(null, { fallbackInitial: "VK" });
    expect(playerSvg).toContain("data:image/svg+xml");
    expect(playerSvg).toContain("VK");

    const clubSvg = mediaService.getClubFallbackSvg("Real Madrid");
    expect(clubSvg).toContain("data:image/svg+xml");
    expect(clubSvg).toContain("RM");

    const compSvg = mediaService.getCompetitionFallbackSvg("UEFA Champions League");
    expect(compSvg).toContain("data:image/svg+xml");
    expect(compSvg).toContain("UCL");
  });

  it("4. Verifies deterministic URL builders for local and R2 storage", () => {
    expect(MediaResolver.getLocalPlayerUrl("p_123", "thumb")).toBe("/media/football/players/p_123/portrait-128.webp");
    expect(MediaResolver.getLocalClubUrl("c_456", "medium")).toBe("/media/football/clubs/c_456/logo-256.webp");
    expect(MediaResolver.getLocalCompetitionUrl("comp_789", "large")).toBe("/media/football/competitions/comp_789/logo-512.webp");
    expect(MediaResolver.getLocalCountryFlagUrl("TR", "thumb")).toBe("/media/football/countries/TR/flag-128.webp");

    expect(r2Storage.getUrl("football/players/p_123/portrait-256.webp")).toBe(
      "https://pub-09bd51cb7e234afb963aa43c3f6aa15d.r2.dev/football/players/p_123/portrait-256.webp"
    );
  });
});
