import { describe, expect, it } from "vitest";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import sharp from "sharp";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
  MediaAcquisitionService,
  MediaIdentityMatcher,
  MediaResolver,
  StrictLicenseVerifier,
  type EntityTarget,
  type IMediaDownloader,
  type IMediaSearchProvider,
  type MediaCandidateItem,
} from "../../features/media";
import { SharpMediaProcessor } from "../../features/media/infrastructure/processor/sharp-media-processor";

describe("Media Pipeline & Resumability", () => {
  it("prevents path traversal in LocalFileAssetStorage", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb-media-test-"));
    const storage = new LocalFileAssetStorage({ baseDir: tempDir });

    await expect(storage.save("../../../secret.txt", "data")).rejects.toThrow("Path traversal attempt detected");
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("executes full acquisition lifecycle and skips already READY entities on resume", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb-media-test-"));
    const storage = new LocalFileAssetStorage({ baseDir: tempDir });
    const registry = new JsonManifestMediaRegistry({ storage, baseDir: tempDir });
    const licenseVerifier = new StrictLicenseVerifier();
    const identityMatcher = new MediaIdentityMatcher();
    const processor = new SharpMediaProcessor();

    // Mock search provider
    const mockSearchProvider: IMediaSearchProvider = {
      providerName: "mock-openverse",
      async searchCandidates(query: string): Promise<MediaCandidateItem[]> {
        return [
          {
            id: "mock-1",
            title: `${query} official match portrait`,
            url: "https://example.com/test-player.png",
            license: "cc0",
            licenseVersion: "1.0",
            licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
            provider: "openverse",
            source: "wikimedia",
            tags: ["football", "player", "portrait"],
          },
        ];
      },
    };

    // Mock downloader producing valid image
    const validImageBuffer = await sharp({
      create: {
        width: 300,
        height: 300,
        channels: 4,
        background: { r: 10, g: 150, b: 50, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    let downloadCount = 0;
    const mockDownloader: IMediaDownloader = {
      async download(url: string) {
        downloadCount++;
        return {
          buffer: validImageBuffer,
          mimeType: "image/png",
          sha256Hash: "mock-hash-123456",
          fileSizeBytes: validImageBuffer.length,
          originalUrl: url,
        };
      },
    };

    const service = new MediaAcquisitionService(
      mockSearchProvider,
      licenseVerifier,
      identityMatcher,
      mockDownloader,
      processor,
      storage,
      registry
    );

    const entities: EntityTarget[] = [
      {
        entityType: "PLAYER",
        entityId: "player-999",
        name: "Test Striker",
        countryName: "Brazil",
      },
    ];

    // First run: acquires asset
    const firstRunStats = await service.acquireBatch(entities, { resume: true });
    expect(firstRunStats.readyCount).toBe(1);
    expect(firstRunStats.skippedAlreadyReadyCount).toBe(0);
    expect(downloadCount).toBe(1);

    // Verify record in registry and on disk
    const stored = await registry.getByEntity("PLAYER", "player-999", "PLAYER_PORTRAIT");
    expect(stored).toBeDefined();
    expect(stored?.status).toBe("READY");
    expect(stored?.license.licenseType).toBe("CC0");

    const fileExists = await storage.exists(stored!.primaryRelativePath);
    expect(fileExists).toBe(true);

    // Second run with --resume: should skip download
    const secondRunStats = await service.acquireBatch(entities, { resume: true });
    expect(secondRunStats.readyCount).toBe(1);
    expect(secondRunStats.skippedAlreadyReadyCount).toBe(1);
    expect(downloadCount).toBe(1); // No new download

    // Resolver test
    const resolver = new MediaResolver(registry);
    const resolvedUrl = await resolver.getPlayerPortraitUrl("player-999");
    expect(resolvedUrl).toContain("/media/football/players/player-999/portrait-256.webp");

    await fs.rm(tempDir, { recursive: true, force: true });
  });
});
