/**
 * CLI Script: Data Release Manager
 * Usage: npx tsx scripts/data-release.ts [list|active|create]
 */

import { PrismaDataReleaseRepository } from "../features/football-data";
import { db } from "../server/db/client";

async function main() {
  const command = process.argv[2] || "list";
  const releaseRepo = new PrismaDataReleaseRepository(db);

  console.log(`\n======================================================`);
  console.log(`📦 FootballMiniverse Data Release Manager`);
  console.log(`======================================================\n`);

  try {
    if (command === "active") {
      const active = await releaseRepo.getLatestActive();
      if (!active) {
        console.log(`⚠️  No active release found in database.`);
      } else {
        console.log(`⭐ Active Release:`);
        console.log(`   - Version: ${active.version}`);
        console.log(`   - Data Date: ${active.dataDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`);
        console.log(`   - Provider: ${active.sourceProvider}`);
        console.log(`   - Players: ${active.playerCount} | Clubs: ${active.clubCount} | Transfers: ${active.transferCount}`);
        console.log(`   - Checksum: ${active.checksum || "N/A"}`);
        console.log(`   - Notes: ${active.notes || "None"}`);
      }
    } else {
      const allReleases = await releaseRepo.getAll();
      console.log(`📜 Release History (${allReleases.length} releases):`);
      if (allReleases.length === 0) {
        console.log(`   (No releases recorded yet)`);
      } else {
        for (const rel of allReleases) {
          const dateStr = rel.dataDate.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
          console.log(`   • [${rel.status}] ${rel.version} (${dateStr}) - ${rel.playerCount} players, ${rel.clubCount} clubs (${rel.sourceProvider})`);
        }
      }
    }
    console.log("");
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`\n❌ Error querying releases: ${message}`);
  } finally {
    await db.$disconnect();
  }
}

main();
