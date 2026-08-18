import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function run() {
  const client = await pool.connect();
  try {
    console.log("Creating expression indexes with text_pattern_ops...");
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_lower_slug_pattern ON players (LOWER(slug) varchar_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_lower_name_pattern ON players (LOWER("displayName") text_pattern_ops);
      CREATE INDEX IF NOT EXISTS idx_players_lower_last_pattern ON players (LOWER("lastName") text_pattern_ops);
    `);
    console.log("Expression pattern indexes created!");

    const t0 = Date.now();
    const explainRes = await client.query(`
      EXPLAIN ANALYZE
      SELECT id, "displayName", "fullName", "slug", "nationalityId", "marketValueEur"
      FROM players
      WHERE LOWER(slug) LIKE 'artem%' OR LOWER("displayName") LIKE 'artem%'
      LIMIT 15;
    `);
    console.log(`Prefix search took ${Date.now() - t0}ms:`);
    console.log(explainRes.rows.map(r => r["QUERY PLAN"]).join("\n"));
  } catch (err) {
    console.error("Error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
