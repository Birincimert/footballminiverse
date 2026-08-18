import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function run() {
  const client = await pool.connect();
  try {
    console.log("Connected to DB, running EXPLAIN ANALYZE...");

    const t0 = Date.now();
    const countRes = await client.query("SELECT COUNT(*) FROM players;");
    console.log(`COUNT(*) took ${Date.now() - t0}ms, count = ${countRes.rows[0].count}`);

    const t1 = Date.now();
    const searchRes = await client.query(`
      SELECT id, "displayName", "fullName", "slug", "nationalityId", "positionCategory", "specificPosition", "marketValueEur"
      FROM players
      WHERE "displayName" ILIKE '%artem%' OR "slug" ILIKE '%artem%'
      ORDER BY "marketValueEur" DESC NULLS LAST
      LIMIT 15;
    `);
    console.log(`ILIKE search took ${Date.now() - t1}ms, found ${searchRes.rows.length} rows`);

    const t2 = Date.now();
    const explainRes = await client.query(`
      EXPLAIN ANALYZE
      SELECT id, "displayName", "fullName", "slug", "nationalityId"
      FROM players
      WHERE "displayName" ILIKE '%artem%' OR "slug" ILIKE '%artem%'
      ORDER BY "marketValueEur" DESC NULLS LAST
      LIMIT 15;
    `);
    console.log("EXPLAIN ANALYZE:");
    console.log(explainRes.rows.map(r => r["QUERY PLAN"]).join("\n"));

    // Check extensions
    const extRes = await client.query("SELECT extname FROM pg_extension;");
    console.log("Installed extensions:", extRes.rows.map(r => r.extname));

    // Check existing indexes on players
    const idxRes = await client.query(`
      SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'players';
    `);
    console.log("Indexes on players table:");
    for (const idx of idxRes.rows) {
      console.log(` - ${idx.indexname}: ${idx.indexdef}`);
    }
  } catch (err) {
    console.error("Error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
