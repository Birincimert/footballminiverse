/**
 * CLI Tool: Invalidate a Media Asset (Takedown / License Revocation)
 * Usage: npx tsx scripts/media-invalidate.ts --id <asset-id> --reason "<reason>"
 * Example: npx tsx scripts/media-invalidate.ts --id player-418-player_portrait --reason "Upstream license disputed"
 */

import {
  JsonManifestMediaRegistry,
  LocalFileAssetStorage,
} from "../features/media";
import { db } from "../server/db/client";

async function main() {
  const args = process.argv.slice(2);
  let id = "";
  let reason = "Manual administrator invalidation";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--id" && args[i + 1]) {
      id = args[++i];
    } else if (args[i] === "--reason" && args[i + 1]) {
      reason = args[++i];
    }
  }

  if (!id) {
    console.log("Usage: npx tsx scripts/media-invalidate.ts --id <asset-id> [--reason \"<reason>\"]");
    process.exit(1);
  }

  console.log("\n============================================================");
  console.log("🛡️ FootballMiniverse — Media Asset Takedown / Invalidation");
  console.log("============================================================\n");

  const storage = new LocalFileAssetStorage();
  const registry = new JsonManifestMediaRegistry({ storage, prisma: db });

  const record = await registry.getById(id);
  if (!record) {
    console.error(`❌ Asset with ID "${id}" not found in media registry.`);
    process.exit(1);
  }

  console.log(`Found asset record:`);
  console.log(`  - Entity: ${record.entityType} ${record.entityId}`);
  console.log(`  - Kind:   ${record.assetKind}`);
  console.log(`  - Status: ${record.status}`);
  console.log(`  - Source: ${record.license.source} (${record.license.provider})`);

  const success = await registry.invalidate(id, reason);
  if (success) {
    console.log(`\n✅ Asset "${id}" successfully INVALIDATED.`);
    console.log(`   - Reason: "${reason}"`);
    console.log(`   - UI will now automatically revert to the athletic monogram/crest fallback.`);
    console.log(`   - Provenance history and audit trail remain preserved.\n`);
  } else {
    console.error(`❌ Failed to invalidate asset "${id}".`);
    process.exit(1);
  }

  try {
    await db.$disconnect();
  } catch {}
}

main();
