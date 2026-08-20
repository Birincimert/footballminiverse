/**
 * CLI Script: Validate Football Dataset Snapshot
 * Usage: npx tsx scripts/data-validate.ts [path-to-dataset.json | path-to-raw-dir]
 */

import { existsSync, lstatSync, readFileSync } from "fs";
import { resolve } from "path";
import { DatasetValidator } from "../features/football-data";
import { StreamingTransfermarktImporter } from "../features/football-data/infrastructure/adapters/transfermarkt/streaming-importer";

async function main() {
  const targetPath =
    process.argv[2] ||
    (existsSync(resolve(process.cwd(), "data/raw/2026.08.05-tm"))
      ? resolve(process.cwd(), "data/raw/2026.08.05-tm")
      : resolve(process.cwd(), "data/fixtures/transfermarkt-sample/dataset.json"));

  console.log(`\n======================================================`);
  console.log(`⚽ FootballMiniverse Data Validation Pipeline`);
  console.log(`📁 Target: ${targetPath}`);
  console.log(`======================================================\n`);

  try {
    const isDirectory = existsSync(targetPath) && lstatSync(targetPath).isDirectory();

    if (isDirectory) {
      console.log(`🔍 Validating full raw .csv.gz dataset snapshot across all 12 tables...`);
      const importer = new StreamingTransfermarktImporter();
      try {
        const result = await importer.validate(targetPath);

        console.log(`\n📊 Table Inventory & Record Counts:`);
        for (const [table, count] of Object.entries(result.counts)) {
          console.log(`  - ${table.padEnd(28)}: ${count.toLocaleString().padStart(10)} rows`);
        }

        if (result.warnings.length > 0) {
          console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
          for (const w of result.warnings) {
            console.log(`   - ${w}`);
          }
        }

        if (!result.isValid) {
          console.error(`\n❌ Validation Errors (${result.errors.length}):`);
          for (const err of result.errors) {
            console.error(`   - ${err}`);
          }
          process.exit(1);
        }

        console.log(`\n🎉 Full snapshot passed all 12 table validation checks!\n`);
      } finally {
        await importer.close();
      }
    } else {
      const rawContent = readFileSync(targetPath, "utf-8");
      const json = JSON.parse(rawContent);

      const validator = new DatasetValidator();
      const result = validator.validate(json);

      console.log(`📊 Validation Summary:`);
      console.log(`  - Status: ${result.isValid ? "✅ VALID" : "❌ INVALID"}`);
      console.log(`  - Countries: ${result.stats.importedCountries}`);
      console.log(`  - Clubs: ${result.stats.importedClubs}`);
      console.log(`  - Players: ${result.stats.importedPlayers}`);
      console.log(`  - Player-Clubs: ${result.stats.importedPlayerClubs}`);
      console.log(`  - Transfers: ${result.stats.importedTransfers}`);
      console.log(`  - Skipped: ${result.stats.skippedRecords}`);
      console.log(`  - Warnings: ${result.stats.warningCount}`);

      if (result.warnings.length > 0) {
        console.log(`\n⚠️  Warnings (${result.warnings.length}):`);
        for (const w of result.warnings) {
          console.log(`   - ${w}`);
        }
      }

      if (!result.isValid) {
        console.error(`\n❌ Validation Errors (${result.errors.length}):`);
        for (const err of result.errors) {
          console.error(`   - ${err}`);
        }
        process.exit(1);
      }

      console.log(`\n🎉 Dataset passed all validation checks successfully!\n`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`\n❌ Failed to process snapshot: ${message}`);
    process.exit(1);
  }
}

main();
