/**
 * CLI Tool: Generate Comprehensive Media Asset Pipeline Report
 * Usage: npx tsx scripts/media-report.ts
 */

import * as fs from "fs/promises";
import * as path from "path";
import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
} from "../features/media";

async function main() {
  console.log("\n============================================================");
  console.log("📊 FootballMiniverse Media Asset Provenance Report");
  console.log("============================================================\n");

  const storage = new LocalFileAssetStorage();
  const registry = new JsonManifestMediaRegistry({ storage });

  const allRecords = await registry.getAll();

  const total = allRecords.length;
  let readyCount = 0;
  let needsReviewCount = 0;
  let cc0Count = 0;
  let pdmCount = 0;
  let totalBytes = 0;

  const entityBreakdown: Record<string, number> = {};
  const sourceBreakdown: Record<string, number> = {};

  for (const rec of allRecords) {
    if (rec.status === "READY") readyCount++;
    if (rec.status === "NEEDS_REVIEW") needsReviewCount++;
    if (rec.license.licenseType === "CC0") cc0Count++;
    if (rec.license.licenseType === "PDM") pdmCount++;

    entityBreakdown[rec.entityType] = (entityBreakdown[rec.entityType] || 0) + 1;
    sourceBreakdown[rec.license.source] = (sourceBreakdown[rec.license.source] || 0) + 1;

    const size =
      (rec.variants.thumb?.fileSizeBytes || 0) +
      (rec.variants.medium?.fileSizeBytes || 0) +
      (rec.variants.large?.fileSizeBytes || 0);
    totalBytes += size;
  }

  console.log(`📦 Registered Media Assets: ${total}`);
  console.log(`   - ✅ READY (Production Approved): ${readyCount}`);
  console.log(`   - ⚠️ NEEDS_REVIEW:                ${needsReviewCount}`);
  console.log(`\n🛡️ License Distribution:`);
  console.log(`   - 📜 CC0 1.0 Universal:           ${cc0Count}`);
  console.log(`   - 🏛️ Public Domain Mark (PDM):    ${pdmCount}`);
  console.log(`\n📂 Entity Breakdown:`);
  for (const [k, v] of Object.entries(entityBreakdown)) {
    console.log(`   - ${k.padEnd(16)}: ${v}`);
  }
  console.log(`\n🌐 Source Distribution:`);
  for (const [k, v] of Object.entries(sourceBreakdown)) {
    console.log(`   - ${k.padEnd(16)}: ${v}`);
  }
  console.log(`\n💾 Total Media Disk Size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB\n`);

  // Write out markdown report
  const reportsDir = path.resolve(process.cwd(), "media", "reports");
  await fs.mkdir(reportsDir, { recursive: true });

  const reportMd = `# FootballMiniverse Media Asset Provenance Report
*Generated: ${new Date().toLocaleString()}*

## Pipeline Health & Statistics

- **Total Assets**: ${total}
- **Production Ready**: ${readyCount}
- **In Review**: ${needsReviewCount}
- **Total Storage Consumed**: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB

### License Breakdown
- **CC0 1.0 Universal**: ${cc0Count}
- **Public Domain Mark (PDM)**: ${pdmCount}

### Entity Coverage
${Object.entries(entityBreakdown)
  .map(([k, v]) => `- **${k}**: ${v}`)
  .join("\n")}

### Sources
${Object.entries(sourceBreakdown)
  .map(([k, v]) => `- **${k}**: ${v}`)
  .join("\n")}
`;

  await fs.writeFile(path.join(reportsDir, "acquisition-report.md"), reportMd, "utf8");
}

main();
