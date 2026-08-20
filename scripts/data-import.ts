/**
 * CLI Script: Import Football Dataset into Database
 * Usage: npx tsx scripts/data-import.ts [path-to-dataset.json | path-to-raw-dir]
 */

import { existsSync, lstatSync, readFileSync } from "fs";
import { resolve } from "path";
import { TransfermarktDatasetImporter } from "../features/football-data";
import { StreamingTransfermarktImporter } from "../features/football-data/infrastructure/adapters/transfermarkt/streaming-importer";
import { db } from "../server/db/client";

async function main() {
  const targetPath =
    process.argv[2] ||
    (existsSync(resolve(process.cwd(), "data/raw/2026.08.05-tm"))
      ? resolve(process.cwd(), "data/raw/2026.08.05-tm")
      : resolve(process.cwd(), "data/fixtures/transfermarkt-sample/dataset.json"));

  console.log(`\n======================================================`);
  console.log(`⚽ FootballMiniverse Data Importer & ETL Pipeline`);
  console.log(`📁 Source: ${targetPath}`);
  console.log(`======================================================\n`);

  try {
    const isDirectory = existsSync(targetPath) && lstatSync(targetPath).isDirectory();

    if (isDirectory) {
      console.log(`🔄 Launching full real dataset streaming ingestion engine...`);
      const importer = new StreamingTransfermarktImporter();
      try {
        const result = await importer.importDataset(targetPath, "2026.08.05-tm");

        if (!result.success) {
          console.error(`\n❌ Import Failed!`);
          for (const err of result.errors) {
            console.error(`   - ${err}`);
          }
          process.exit(1);
        }

        console.log(`\n✅ Full Snapshot Import Succeeded!`);
        console.log(`📦 Release Version: ${result.releaseVersion}`);
        console.log(`🔒 Checksum: ${result.checksum}`);
        console.log(`⏱️ Duration: ${result.stats.durationSeconds}s`);
        console.log(`\n📊 Persistence Summary Across All 12 Tables:`);
        console.log(`   - Competitions: ${result.stats.competitions.toLocaleString()}`);
        console.log(`   - Countries: ${result.stats.countries.toLocaleString()}`);
        console.log(`   - National Teams: ${result.stats.nationalTeams.toLocaleString()}`);
        console.log(`   - Catalog Clubs: ${result.stats.clubs.toLocaleString()}`);
        console.log(`   - Unlisted/Stub Clubs: ${result.stats.unlistedClubs.toLocaleString()}`);
        console.log(`   - Total Clubs: ${(result.stats.clubs + result.stats.unlistedClubs).toLocaleString()}`);
        console.log(`   - Players: ${result.stats.players.toLocaleString()}`);
        console.log(`   - Derived Player-Clubs: ${result.stats.playerClubs.toLocaleString()}`);
        console.log(`   - Player National Teams: ${result.stats.playerNationalTeams.toLocaleString()}`);
        console.log(`   - Transfers: ${result.stats.transfers.toLocaleString()}`);
        console.log(`   - Player Valuations: ${result.stats.playerValuations.toLocaleString()}`);
        console.log(`   - Games: ${result.stats.games.toLocaleString()}`);
        console.log(`   - Club Games: ${result.stats.clubGames.toLocaleString()}`);
        console.log(`   - Match Appearances: ${result.stats.appearances.toLocaleString()}`);
        console.log(`   - Game Events: ${result.stats.gameEvents.toLocaleString()}`);
        console.log(`   - Game Lineups: ${result.stats.gameLineups.toLocaleString()}`);
        console.log(`   - Total Ingested Records: ${result.stats.totalRecords.toLocaleString()}`);
        console.log(`   - Skipped Orphan Records: ${result.stats.skippedRecords.toLocaleString()}`);

        if (result.warnings.length > 0) {
          console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
          for (const w of result.warnings) {
            console.log(`   - ${w}`);
          }
        }

        console.log(`\n🚀 Football dataset foundation is active and ready for game consumption!\n`);
      } finally {
        await importer.close();
      }
    } else {
      const rawContent = readFileSync(targetPath, "utf-8");
      const json = JSON.parse(rawContent);

      const importer = new TransfermarktDatasetImporter(db);
      const result = await importer.import(json);

      if (!result.success) {
        console.error(`\n❌ Import Failed!`);
        for (const err of result.errors) {
          console.error(`   - ${err}`);
        }
        process.exit(1);
      }

      console.log(`\n✅ Import Succeeded!`);
      console.log(`📦 Release Version: ${result.dataRelease?.version}`);
      console.log(`📅 Data Date: ${result.dataRelease?.dataDate.toISOString()}`);
      console.log(`🔒 Checksum: ${result.dataRelease?.checksum}`);
      console.log(`\n📊 Persistence Stats:`);
      console.log(`   - Countries: ${result.stats.importedCountries}`);
      console.log(`   - Clubs: ${result.stats.importedClubs}`);
      console.log(`   - Players: ${result.stats.importedPlayers}`);
      console.log(`   - Player-Clubs: ${result.stats.importedPlayerClubs}`);
      console.log(`   - Transfers: ${result.stats.importedTransfers}`);
      console.log(`   - Skipped: ${result.stats.skippedRecords}`);

      if (result.warnings.length > 0) {
        console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
        for (const w of result.warnings) {
          console.log(`   - ${w}`);
        }
      }

      console.log(`\n🚀 Football dataset is ready for game consumption!\n`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`\n❌ Unexpected import error: ${message}`);
    process.exit(1);
  } finally {
    await db.$disconnect();
  }
}

main();
