/**
 * CLI Tool: Cleanup Temporary, Orphaned, or Rejected Media Files
 * Usage: npx tsx scripts/media-cleanup.ts
 */

import * as fs from "fs/promises";
import * as path from "path";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
} from "../features/media";

async function main() {
  console.log("\n============================================================");
  console.log("🧹 FootballMiniverse — Media Asset Storage Cleanup");
  console.log("============================================================\n");

  const storage = new LocalFileAssetStorage();
  const registry = new JsonManifestMediaRegistry({ storage });

  const allRecords = await registry.getAll();
  const knownRelPaths = new Set<string>();

  for (const rec of allRecords) {
    knownRelPaths.add(rec.primaryRelativePath);
    if (rec.variants.thumb) knownRelPaths.add(rec.variants.thumb.relativePath);
    if (rec.variants.medium) knownRelPaths.add(rec.variants.medium.relativePath);
    if (rec.variants.large) knownRelPaths.add(rec.variants.large.relativePath);
    knownRelPaths.add(`${path.dirname(rec.primaryRelativePath)}/metadata.json`);
  }
  knownRelPaths.add("manifest.json");

  const baseDir = path.resolve(process.cwd(), "public", "media");
  let scannedCount = 0;
  let deletedCount = 0;

  async function walk(dir: string) {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath);
        } else if (entry.isFile()) {
          scannedCount++;
          const rel = path.relative(baseDir, fullPath).replace(/\\/g, "/");
          if (!knownRelPaths.has(rel) && !rel.endsWith(".gitkeep")) {
            console.log(`🗑️ Removing unindexed/orphaned file: ${rel}`);
            await fs.unlink(fullPath);
            deletedCount++;
          }
        }
      }
    } catch {}
  }

  await walk(baseDir);

  console.log(`\nScan complete:`);
  console.log(`  - Files scanned: ${scannedCount}`);
  console.log(`  - Orphaned removed: ${deletedCount}\n`);
}

main();
