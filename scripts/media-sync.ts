/**
 * Media Synchronization Script: Local to Cloudflare R2
 * Usage: npx tsx scripts/media-sync.ts [--force]
 * High-performance concurrent sync of WebP variants and manifests to Cloudflare R2.
 */

import "dotenv/config";
import * as fs from "fs/promises";
import * as path from "path";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
  R2AssetStorage,
} from "../features/media";
import { db } from "../server/db/client";

interface SyncStats {
  totalFilesFound: number;
  uploadedFiles: number;
  skippedFiles: number;
  failedFiles: number;
  totalBytesUploaded: number;
  dbRecordsUpdated: number;
}

async function getAllFiles(dir: string, baseDir: string = dir): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await getAllFiles(fullPath, baseDir);
      files.push(...nested);
    } else {
      files.push(fullPath);
    }
  }

  return files;
}

async function runPool<T>(items: T[], concurrency: number, worker: (item: T, idx: number) => Promise<void>) {
  let index = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const currentIndex = index++;
      if (currentIndex >= items.length) break;
      await worker(items[currentIndex], currentIndex);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const force = process.argv.includes("--force");

  console.log("\n============================================================");
  console.log("☁️  FootballMiniverse — Cloudflare R2 Media Sync Pipeline");
  console.log("============================================================\n");

  const r2 = new R2AssetStorage();
  const localStorage = new LocalFileAssetStorage();
  const registry = new JsonManifestMediaRegistry({ storage: localStorage, prisma: db });

  const bucketName = process.env.R2_BUCKET_NAME || "footballminiverse-media";
  const publicUrlPrefix = process.env.R2_PUBLIC_URL || "https://media.footballminiverse.com";

  console.log(`📦 Target R2 Bucket:   ${bucketName}`);
  console.log(`🌐 R2 CDN Public URL:  ${publicUrlPrefix}`);
  console.log(`🔄 Force Re-upload:    ${force ? "YES" : "NO (incremental)"}`);
  console.log(`⚡ Concurrency:        20 parallel streams\n`);

  const mediaDir = path.resolve(process.cwd(), "public", "media");
  const allFilePaths = await getAllFiles(mediaDir);

  const stats: SyncStats = {
    totalFilesFound: allFilePaths.length,
    uploadedFiles: 0,
    skippedFiles: 0,
    failedFiles: 0,
    totalBytesUploaded: 0,
    dbRecordsUpdated: 0,
  };

  console.log(`🚀 Found ${allFilePaths.length} media files in ${mediaDir}. Syncing to R2...\n`);

  let completedCount = 0;

  await runPool(allFilePaths, 20, async (filePath) => {
    const relativeToMedia = path.relative(mediaDir, filePath).replace(/\\/g, "/");

    try {
      const fileBuffer = await fs.readFile(filePath);
      const contentType = relativeToMedia.endsWith(".webp")
        ? "image/webp"
        : relativeToMedia.endsWith(".json")
        ? "application/json"
        : relativeToMedia.endsWith(".png")
        ? "image/png"
        : "application/octet-stream";

      let attempts = 0;
      let success = false;
      let lastErr: unknown = null;

      while (attempts < 3 && !success) {
        attempts++;
        try {
          if (!force) {
            const alreadyExists = await r2.exists(relativeToMedia);
            if (alreadyExists) {
              stats.skippedFiles++;
              completedCount++;
              if (completedCount % 100 === 0 || completedCount === allFilePaths.length) {
                console.log(`  [${completedCount}/${allFilePaths.length}] ⏭️  Progress check (${stats.uploadedFiles} uploaded, ${stats.skippedFiles} cached)`);
              }
              return;
            }
          }

          await r2.save(relativeToMedia, fileBuffer, contentType);
          stats.uploadedFiles++;
          stats.totalBytesUploaded += fileBuffer.length;
          completedCount++;
          success = true;

          if (completedCount % 50 === 0 || completedCount === allFilePaths.length) {
            console.log(`  [${completedCount}/${allFilePaths.length}] ⬆️  Uploaded ${stats.uploadedFiles} files (${(stats.totalBytesUploaded / 1024).toFixed(0)} KB)`);
          }
        } catch (err: unknown) {
          lastErr = err;
          if (attempts < 3) {
            await new Promise((r) => setTimeout(r, 200 * attempts));
          }
        }
      }

      if (!success) {
        stats.failedFiles++;
        completedCount++;
        console.error(`  ❌ Failed: ${relativeToMedia}: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`);
      }
    } catch (err: unknown) {
      stats.failedFiles++;
      completedCount++;
      console.error(`  ❌ Read/process error: ${relativeToMedia}: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  // Sync DB records with R2 URLs
  console.log("\n🔄 Synchronizing Database MediaAsset records with R2 CDN URLs...");
  const records = await registry.getAll();

  const entityTypeMapping: Record<string, "PLAYER" | "CLUB" | "COUNTRY" | "COMPETITION"> = {
    PLAYER: "PLAYER",
    CLUB: "CLUB",
    COUNTRY: "COUNTRY",
    NATIONAL_TEAM: "COUNTRY",
    COMPETITION: "COMPETITION",
  };

  const assetTypeMapping: Record<string, "PLAYER_AVATAR" | "CLUB_LOGO" | "COUNTRY_FLAG" | "COMPETITION_LOGO"> = {
    PLAYER_PORTRAIT: "PLAYER_AVATAR",
    CLUB_LOGO: "CLUB_LOGO",
    COUNTRY_FLAG: "COUNTRY_FLAG",
    NATIONAL_TEAM_EMBLEM: "COUNTRY_FLAG",
    COMPETITION_LOGO: "COMPETITION_LOGO",
  };

  await runPool(records, 10, async (record) => {
    if (record.status !== "READY") return;

    const r2PrimaryUrl = r2.getUrl(record.primaryRelativePath);

    try {
      await db.mediaAsset.upsert({
        where: {
          entityType_entityId_assetType: {
            entityType: entityTypeMapping[record.entityType] || "PLAYER",
            entityId: record.entityId,
            assetType: assetTypeMapping[record.assetKind] || "PLAYER_AVATAR",
          },
        },
        update: {
          url: r2PrimaryUrl,
          provider: record.license.provider,
          licenseType: record.license.licenseType === "CC0" ? "CREATIVE_COMMONS" : "PUBLIC_DOMAIN",
          attribution: record.license.attributionText,
          isApprovedForProduction: true,
          updatedAt: new Date(),
        },
        create: {
          id: record.id,
          entityType: entityTypeMapping[record.entityType] || "PLAYER",
          entityId: record.entityId,
          assetType: assetTypeMapping[record.assetKind] || "PLAYER_AVATAR",
          url: r2PrimaryUrl,
          provider: record.license.provider,
          licenseType: record.license.licenseType === "CC0" ? "CREATIVE_COMMONS" : "PUBLIC_DOMAIN",
          attribution: record.license.attributionText,
          isApprovedForProduction: true,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
        },
      });
      stats.dbRecordsUpdated++;
    } catch (err: unknown) {
      console.warn(
        `  ⚠️ DB upsert warning for ${record.id}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  });

  console.log("\n============================================================");
  console.log("📊 R2 Synchronization Summary");
  console.log("============================================================");
  console.log(`  📁 Total Local Files:      ${stats.totalFilesFound}`);
  console.log(`  ⬆️  Files Uploaded to R2:   ${stats.uploadedFiles}`);
  console.log(`  ⏭️  Files Already in R2:    ${stats.skippedFiles}`);
  console.log(`  ❌ Failed Uploads:         ${stats.failedFiles}`);
  console.log(`  💾 Total Upload Bandwidth: ${(stats.totalBytesUploaded / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  🗄️  DB MediaAsset Upserted: ${stats.dbRecordsUpdated}`);
  console.log("============================================================\n");

  await db.$disconnect();

  if (stats.failedFiles > 0) {
    process.exit(1);
  }
}

main().catch(async (err) => {
  console.error("Fatal sync error:", err);
  await db.$disconnect();
  process.exit(1);
});
