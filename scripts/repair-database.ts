/**
 * Ultra-Fast Database Repair & Indexing Engine
 */

import "dotenv/config";
import { Pool } from "pg";
import { createReadStream, existsSync } from "fs";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { join } from "path";
import {
  CANONICAL_COUNTRIES,
  COUNTRY_BY_ID,
  resolveCanonicalCountry,
} from "../features/football-data/domain/country-catalog";

async function main() {
  const connStr = process.env.DATABASE_URL;
  if (!connStr) {
    console.error("❌ DATABASE_URL is not set in environment or .env!");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: connStr, max: 10 });
  const client = await pool.connect();

  console.log("\n======================================================");
  console.log("🛠️  FootballMiniverse Database Repair & Indexing Engine");
  console.log("======================================================\n");

  try {
    const now = new Date();

    // ----------------------------------------------------
    // STEP 1: Populate / Update Canonical Countries
    // ----------------------------------------------------
    console.log("📍 Step 1/4: Seeding & Updating Canonical Countries...");

    // Fallback unknown country
    await client.query(
      `INSERT INTO countries (id, name, code, "flagEmoji", continent, "createdAt", "updatedAt")
       VALUES ('unknown', 'Unknown Country', 'XX', '🌐', 'Unknown', $1, $1)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         code = EXCLUDED.code,
         "flagEmoji" = EXCLUDED."flagEmoji",
         continent = EXCLUDED.continent,
         "updatedAt" = EXCLUDED."updatedAt"`,
      [now]
    );

    // Upsert each canonical country cleanly
    for (const c of CANONICAL_COUNTRIES) {
      await client.query(
        `INSERT INTO countries (id, name, code, "flagEmoji", continent, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           code = EXCLUDED.code,
           "flagEmoji" = EXCLUDED."flagEmoji",
           continent = EXCLUDED.continent,
           "updatedAt" = EXCLUDED."updatedAt"`,
        [c.id, c.name, c.code, c.flagEmoji, c.continent || "Unknown", now, now]
      );
    }
    console.log(`   ✅ Synced ${CANONICAL_COUNTRIES.length + 1} canonical countries.`);

    // ----------------------------------------------------
    // STEP 2: Read raw players.csv.gz
    // ----------------------------------------------------
    console.log("🏃 Step 2/4: Reading players data and preparing updates...");
    const rawPath = join(process.cwd(), "data/raw/2026.08.05-tm/players.csv.gz");

    const playerUpdates: Array<{ id: string; nationalityId: string; countryOfBirth: string | null; specificPosition: string | null }> = [];

    if (existsSync(rawPath)) {
      console.log(`   📖 Streaming raw players from ${rawPath}...`);
      const stream = createReadStream(rawPath).pipe(createGunzip()).pipe(parse({ columns: true, relax_quotes: true }));
      for await (const row of stream) {
        const id = String(row.player_id || row.id).trim();
        const rawCit = row.country_of_citizenship?.trim() || row.country_of_birth?.trim();
        const resolvedCountry = resolveCanonicalCountry(rawCit);

        // Ensure foreign key integrity
        const validNationalityId = COUNTRY_BY_ID.has(resolvedCountry.id) ? resolvedCountry.id : "unknown";

        let subPos = row.sub_position?.trim() || row.position?.trim();
        if (subPos && (subPos.toLowerCase() === "missing" || subPos.toLowerCase() === "unknown")) {
          subPos = "Midfielder";
        }

        playerUpdates.push({
          id,
          nationalityId: validNationalityId,
          countryOfBirth: row.country_of_birth?.trim() || null,
          specificPosition: subPos || null,
        });
      }
      console.log(`   ✅ Loaded ${playerUpdates.length} player updates.`);
    }

    // ----------------------------------------------------
    // STEP 3: High-speed temp table update
    // ----------------------------------------------------
    console.log("💾 Step 3/4: Executing high-speed update on PostgreSQL...");

    await client.query(`
      DROP TABLE IF EXISTS temp_player_updates;
      CREATE TEMP TABLE temp_player_updates (
        id TEXT PRIMARY KEY,
        "nationalityId" TEXT,
        "countryOfBirth" TEXT,
        "specificPosition" TEXT
      );
    `);

    // Batch insert into temp table
    const batchSize = 1000;
    for (let i = 0; i < playerUpdates.length; i += batchSize) {
      const slice = playerUpdates.slice(i, i + batchSize);
      const placeholders: string[] = [];
      const values: (string | null)[] = [];
      let pIdx = 1;

      for (const item of slice) {
        placeholders.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
        values.push(item.id, item.nationalityId, item.countryOfBirth, item.specificPosition);
      }

      await client.query(
        `INSERT INTO temp_player_updates (id, "nationalityId", "countryOfBirth", "specificPosition")
         VALUES ${placeholders.join(", ")}
         ON CONFLICT (id) DO NOTHING;`,
        values
      );
    }
    console.log(`   Inserted ${playerUpdates.length} rows into temp table.`);

    // Perform the set-based UPDATE
    const updateResult = await client.query(`
      UPDATE players p
      SET "nationalityId" = COALESCE(t."nationalityId", p."nationalityId"),
          "countryOfBirth" = COALESCE(t."countryOfBirth", p."countryOfBirth"),
          "specificPosition" = COALESCE(t."specificPosition", p."specificPosition"),
          "updatedAt" = NOW()
      FROM temp_player_updates t
      WHERE p.id = t.id;
    `);
    console.log(`   ✅ Updated ${updateResult.rowCount} players successfully!`);

    // Clean any remaining missing positions
    const cleanPos = await client.query(`
      UPDATE players
      SET "specificPosition" = 'Midfielder'
      WHERE "specificPosition" ILIKE 'missing' OR "specificPosition" IS NULL;
    `);
    console.log(`   ✅ Cleaned ${cleanPos.rowCount} players with missing positions.`);

    // ----------------------------------------------------
    // STEP 4: Apply Database Performance Indexes
    // ----------------------------------------------------
    console.log("⚡ Step 4/4: Creating PostgreSQL Performance & Text Pattern Indexes...");

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_lower_slug_pattern ON players (LOWER(slug) varchar_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_lower_name_pattern ON players (LOWER("displayName") text_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_lower_last_pattern ON players (LOWER("lastName") text_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_lower_full_pattern ON players (LOWER("fullName") text_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_mv_desc ON players ("marketValueEur" DESC NULLS LAST);
    `);
    console.log("   ✅ Created text_pattern_ops expression indexes.");

    // ----------------------------------------------------
    // VERIFICATION CHECK
    // ----------------------------------------------------
    console.log("\n🔍 Running Verification Checks...");
    const sampleCheck = await client.query(`
      SELECT p.id, p."displayName", p.slug, p."positionCategory", p."specificPosition", p."nationalityId",
             c.name as "countryName", c.code as "countryCode", c."flagEmoji"
      FROM players p
      LEFT JOIN countries c ON p."nationalityId" = c.id
      WHERE p."displayName" ILIKE '%Dovbyk%' OR p."displayName" ILIKE '%Arda Guler%' OR p."displayName" ILIKE '%Messi%'
      ORDER BY p."marketValueEur" DESC NULLS LAST
      LIMIT 10;
    `);

    console.log("\nSample Players in Database:");
    for (const r of sampleCheck.rows) {
      console.log(` - ${r.displayName} (${r.flagEmoji} ${r.countryName} [${r.countryCode}]) | Pos: ${r.specificPosition} (${r.positionCategory})`);
    }

    console.log("\n🎉 Database repair and optimization completed successfully!\n");
  } catch (err) {
    console.error("❌ Migration failed:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
