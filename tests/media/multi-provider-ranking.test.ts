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
  StrictLicenseVerifier,
  type EntityTarget,
  type IMediaDownloader,
  type IMediaSearchProvider,
  type MediaCandidateItem,
} from "../../features/media";
import { SharpMediaProcessor } from "../../features/media/infrastructure/processor/sharp-media-processor";

describe("Multi-Provider Candidate Ranking", () => {
  it("prefers CC0 candidates over PDM candidates when both pass identity matching", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb-media-ranking-"));
    const storage = new LocalFileAssetStorage({ baseDir: tempDir });
    const registry = new JsonManifestMediaRegistry({ storage, baseDir: tempDir });
    const licenseVerifier = new StrictLicenseVerifier();
    const identityMatcher = new MediaIdentityMatcher();
    const processor = new SharpMediaProcessor();

    // Provider A returns PDM candidate
    const providerA: IMediaSearchProvider = {
      providerName: "openverse",
      async searchCandidates(): Promise<MediaCandidateItem[]> {
        return [
          {
            id: "ov-1",
            title: "Diego Maradona football legend match photo",
            url: "https://example.com/maradona-pdm.png",
            license: "pdm",
            provider: "openverse",
            source: "flickr",
            tags: ["football", "argentina", "maradona"],
            width: 800,
            height: 800,
          },
        ];
      },
    };

    // Provider B returns CC0 candidate
    const providerB: IMediaSearchProvider = {
      providerName: "wikimedia",
      async searchCandidates(): Promise<MediaCandidateItem[]> {
        return [
          {
            id: "wm-1",
            title: "Diego Maradona portrait football Argentina",
            url: "https://example.com/maradona-cc0.png",
            license: "cc0",
            provider: "wikimedia",
            source: "wikimedia",
            tags: ["football", "argentina", "maradona", "player"],
            width: 1024,
            height: 1024,
          },
        ];
      },
    };

    const validBuffer = await sharp({
      create: {
        width: 400,
        height: 400,
        channels: 4,
        background: { r: 100, g: 200, b: 250, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    let downloadedUrl = "";
    const downloader: IMediaDownloader = {
      async download(url: string) {
        downloadedUrl = url;
        return {
          buffer: validBuffer,
          mimeType: "image/png",
          sha256Hash: "mock-hash-ranking-123",
          fileSizeBytes: validBuffer.length,
          originalUrl: url,
        };
      },
    };

    const service = new MediaAcquisitionService(
      [providerA, providerB],
      licenseVerifier,
      identityMatcher,
      downloader,
      processor,
      storage,
      registry
    );

    const entity: EntityTarget = {
      entityType: "PLAYER",
      entityId: "maradona-10",
      name: "Diego Maradona",
      countryName: "Argentina",
    };

    const result = await service.acquireEntityMedia(entity, { provider: "all" });
    expect(result.status).toBe("READY");
    expect(result.record?.license.licenseType).toBe("CC0");
    expect(result.providerUsed).toBe("wikimedia");
    expect(downloadedUrl).toBe("https://example.com/maradona-cc0.png");

    await fs.rm(tempDir, { recursive: true, force: true });
  });
});
