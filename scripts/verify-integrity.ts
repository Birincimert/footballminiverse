/**
 * Post-Ingestion Referential Integrity Verification Script
 */

import { Pool } from "pg";
import "dotenv/config";

async function main() {
  const pool = new Pool({
    connectionString:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public",
  });

  const checks = [
    {
      name: "Player -> Country FK",
      sql: `SELECT count(*) FROM players p LEFT JOIN countries c ON p."nationalityId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "Club -> Country FK",
      sql: `SELECT count(*) FROM clubs cl LEFT JOIN countries c ON cl."countryId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "PlayerClub -> Player FK",
      sql: `SELECT count(*) FROM player_clubs pc LEFT JOIN players p ON pc."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "PlayerClub -> Club FK",
      sql: `SELECT count(*) FROM player_clubs pc LEFT JOIN clubs cl ON pc."clubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Transfer -> Player FK",
      sql: `SELECT count(*) FROM transfers t LEFT JOIN players p ON t."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Transfer -> ToClub FK",
      sql: `SELECT count(*) FROM transfers t LEFT JOIN clubs cl ON t."toClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "PlayerValuation -> Player FK",
      sql: `SELECT count(*) FROM player_valuations pv LEFT JOIN players p ON pv."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Game -> Competition FK",
      sql: `SELECT count(*) FROM games g LEFT JOIN competitions c ON g."competitionId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "Game -> HomeClub FK",
      sql: `SELECT count(*) FROM games g LEFT JOIN clubs cl ON g."homeClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Game -> AwayClub FK",
      sql: `SELECT count(*) FROM games g LEFT JOIN clubs cl ON g."awayClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Appearance -> Game FK",
      sql: `SELECT count(*) FROM appearances a LEFT JOIN games g ON a."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "Appearance -> Player FK",
      sql: `SELECT count(*) FROM appearances a LEFT JOIN players p ON a."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Appearance -> Competition FK",
      sql: `SELECT count(*) FROM appearances a LEFT JOIN competitions c ON a."competitionId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "GameLineup -> Game FK",
      sql: `SELECT count(*) FROM game_lineups gl LEFT JOIN games g ON gl."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "GameLineup -> Player FK",
      sql: `SELECT count(*) FROM game_lineups gl LEFT JOIN players p ON gl."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "GameLineup -> Club FK",
      sql: `SELECT count(*) FROM game_lineups gl LEFT JOIN clubs cl ON gl."clubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "GameEvent -> Game FK",
      sql: `SELECT count(*) FROM game_events ge LEFT JOIN games g ON ge."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "GameEvent -> Player FK",
      sql: `SELECT count(*) FROM game_events ge LEFT JOIN players p ON ge."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "GameEvent -> Club FK",
      sql: `SELECT count(*) FROM game_events ge LEFT JOIN clubs cl ON ge."clubId" = cl.id WHERE cl.id IS NULL`,
    },
  ];

  console.log(`\n======================================================`);
  console.log(`🔍 Relational & Foreign Key Integrity Audit`);
  console.log(`======================================================\n`);

  let allPassed = true;
  for (const c of checks) {
    const res = await pool.query(c.sql);
    const count = parseInt(res.rows[0].count, 10);
    const status = count === 0 ? "✅ 0 orphans (PASS)" : `❌ ${count} orphans (FAIL)`;
    console.log(`  ${c.name.padEnd(35)} : ${status}`);
    if (count > 0) allPassed = false;
  }

  console.log(`\n------------------------------------------------------`);
  console.log(
    `Overall Integrity Status: ${
      allPassed ? "✅ 100% RELATIONAL INTEGRITY VERIFIED" : "❌ Integrity issues detected"
    }`
  );
  console.log(`------------------------------------------------------\n`);

  await pool.end();
}

main().catch((err) => {
  console.error("Integrity check error:", err);
  process.exit(1);
});
