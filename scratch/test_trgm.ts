import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function run() {
  const client = await pool.connect();
  try {
    console.log("Checking pg_trgm support...");
    await client.query("CREATE EXTENSION IF NOT EXISTS pg_trgm;");
    console.log("pg_trgm extension enabled successfully!");

    console.log("Creating GIN trigram indexes on players...");
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_display_name_trgm ON players USING gin ("displayName" gin_trgm_ops);
      CREATE INDEX IF NOT EXISTS idx_players_slug_trgm ON players USING gin (slug gin_trgm_ops);
      CREATE INDEX IF NOT EXISTS idx_players_full_name_trgm ON players USING gin ("fullName" gin_trgm_ops);
    `);
    console.log("Indexes created successfully!");

    const t0 = Date.now();
    const explainRes = await client.query(`
      EXPLAIN ANALYZE
      SELECT id, "displayName", "fullName", "slug", "nationalityId"
      FROM players
      WHERE "displayName" ILIKE '%artem%' OR slug ILIKE '%artem%'
      LIMIT 15;
    `);
    console.log(`Query with GIN index took ${Date.now() - t0}ms:`);
    console.log(explainRes.rows.map(r => r["QUERY PLAN"]).join("\n"));
  } catch (err) {
    console.error("Error with pg_trgm:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
