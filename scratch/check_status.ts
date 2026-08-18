import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE "nationalityId" != 'unknown') as resolved_nat,
        COUNT(*) FILTER (WHERE "specificPosition" = 'Missing') as missing_pos
      FROM players;
    `);
    console.log("Current DB status:", res.rows[0]);
  } finally {
    client.release();
    await pool.end();
  }
}

check();
