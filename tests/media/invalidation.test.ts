import { describe, expect, it } from "vitest";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
  MediaResolver,
  type MediaProvenanceRecord,
} from "../../features/media";

describe("Media Invalidation & Takedown", () => {
  it("marks status as INVALIDATED and hides public URL in MediaResolver", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb-media-invalidation-"));
    const storage = new LocalFileAssetStorage({ baseDir: tempDir });
    const registry = new JsonManifestMediaRegistry({ storage, baseDir: tempDir });
    const resolver = new MediaResolver(registry);

    const now = new Date();
    const record: MediaProvenanceRecord = {
      id: "player-999-player_portrait",
      entityType: "PLAYER",
      entityId: "999",
      assetKind: "PLAYER_PORTRAIT",
      status: "READY",
      license: {
        licenseType: "CC0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        source: "wikimedia",
        provider: "wikimedia",
        originalUrl: "https://example.com/photo.jpg",
        verifiedAt: now,
        verificationMethod: "STRICT_METADATA_MATCH",
      },
      originalUrl: "https://example.com/photo.jpg",
      verifiedAt: now,
      sha256Hash: "sha256-mock-hash",
      sourceWidth: 500,
      sourceHeight: 500,
      sourceMimeType: "image/jpeg",
      variants: {
        medium: {
          size: 256,
          relativePath: "football/players/999/portrait-256.webp",
          publicUrl: "/media/football/players/999/portrait-256.webp",
          width: 256,
          height: 256,
          fileSizeBytes: 10000,
          mimeType: "image/webp",
        },
      },
      primaryRelativePath: "football/players/999/portrait.webp",
      primaryPublicUrl: "/media/football/players/999/portrait.webp",
      createdAt: now,
      updatedAt: now,
    };

    // Save active record
    await registry.save(record);

    // Verify it resolves while READY
    const activeUrl = await resolver.getPlayerPortraitUrl("999");
    expect(activeUrl).toBe("/media/football/players/999/portrait-256.webp");

    // Invalidate record
    const reason = "Upstream copyright dispute received from rights holder";
    const invalidated = await registry.invalidate(record.id, reason);
    expect(invalidated).toBe(true);

    // Verify status in registry
    const updatedRecord = await registry.getById(record.id);
    expect(updatedRecord?.status).toBe("INVALIDATED");
    expect(updatedRecord?.invalidationReason).toBe(reason);
    expect(updatedRecord?.invalidatedAt).toBeDefined();

    // Verify resolver returns null (triggering UI monogram fallback)
    const afterInvalidationUrl = await resolver.getPlayerPortraitUrl("999");
    expect(afterInvalidationUrl).toBeNull();

    await fs.rm(tempDir, { recursive: true, force: true });
  });
});
