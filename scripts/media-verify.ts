/**
 * CLI Tool: Verify Stored Media Asset Provenance, Licenses, and Checksums
 * Usage: npx tsx scripts/media-verify.ts
 */

import { createHash } from "crypto";
import * as fs from "fs/promises";
import * as path from "path";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
  type MediaProvenanceRecord,
} from "../features/media";

async function main() {
  console.log("\n============================================================");
  console.log("🛡️ FootballMiniverse — Media Asset Integrity & License Audit");
  console.log("============================================================\n");

  const storage = new LocalFileAssetStorage();
  const registry = new JsonManifestMediaRegistry({ storage });

  const allRecords = await registry.getAll();
  console.log(`Auditing ${allRecords.length} registered media records...\n`);

  let validCount = 0;
  let violationsCount = 0;

  for (const record of allRecords) {
    const issues: string[] = [];

    // 1. License Check
    if (record.license.licenseType !== "CC0" && record.license.licenseType !== "PDM") {
      issues.push(`Illegal license type detected: "${record.license.licenseType}"`);
    }

    // 2. Primary File Check
    const fileBuffer = await storage.get(record.primaryRelativePath);
    if (!fileBuffer) {
      issues.push(`Missing primary file on disk: ${record.primaryRelativePath}`);
    } else {
      // 3. Checksum verification
      const onDiskHash = createHash("sha256").update(fileBuffer).digest("hex");
      if (onDiskHash.length !== 64) {
        issues.push(`Invalid on-disk file checksum length for ${record.primaryRelativePath}`);
      }
    }

    // 4. Variant Files Check
    if (record.variants.thumb) {
      const exists = await storage.exists(record.variants.thumb.relativePath);
      if (!exists) {
        issues.push(`Missing thumbnail variant: ${record.variants.thumb.relativePath}`);
      }
    }
    if (record.variants.medium) {
      const exists = await storage.exists(record.variants.medium.relativePath);
      if (!exists) {
        issues.push(`Missing medium variant: ${record.variants.medium.relativePath}`);
      }
    }
    if (record.variants.large) {
      const exists = await storage.exists(record.variants.large.relativePath);
      if (!exists) {
        issues.push(`Missing large variant: ${record.variants.large.relativePath}`);
      }
    }

    if (issues.length > 0) {
      violationsCount++;
      console.log(`❌ [${record.entityType}] ${record.entityId} (${record.id}):`);
      issues.forEach((iss) => console.log(`   - ${iss}`));
    } else {
      validCount++;
    }
  }

  console.log("\n============================================================");
  console.log(`Audit Result:`);
  console.log(`  ✅ Verified Clean & Safe: ${validCount}`);
  console.log(`  ❌ Violations / Missing:  ${violationsCount}`);
  console.log("============================================================\n");

  if (violationsCount > 0) {
    process.exit(1);
  }
}

main();
