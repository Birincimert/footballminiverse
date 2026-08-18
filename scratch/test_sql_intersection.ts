import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testFastClubIntersection(clubIdA: string, clubIdB: string) {
  const client = await pool.connect();
  try {
    const sql = `
      SELECT p.id, p."displayName", p."marketValueEur"
      FROM player_clubs pc1
      JOIN player_clubs pc2 ON pc1."playerId" = pc2."playerId" AND pc2."clubId" = $2
      JOIN players p ON pc1."playerId" = p.id
      WHERE pc1."clubId" = $1
      LIMIT 10;
    `;
    const t0 = Date.now();
    const res = await client.query(sql, [clubIdA, clubIdB]);
    console.log(`Query between club ${clubIdA} and ${clubIdB} returned ${res.rowCount} rows in ${Date.now() - t0}ms.`);
    return res.rows;
  } finally {
    client.release();
  }
}

async function run() {
  // Real Madrid (418) and FC Barcelona (131)
  await testFastClubIntersection("418", "131");
  // Inter (46) and AC Milan (5)
  await testFastClubIntersection("46", "5");
  // Chelsea (631) and Arsenal (11)
  await testFastClubIntersection("631", "11");
  await pool.end();
}

run();
