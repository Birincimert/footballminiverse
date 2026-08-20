/**
 * Post-Ingestion Referential Integrity & Foreign Key Verification Script
 * Uses canonical database client with dynamic constraint validation
 * Authoritative source: docs/handbook/07_DATABASE.md
 */

import { Prisma } from "@prisma/client";
import { db } from "../server/db/client";

async function main() {
  console.log("\n================================================================================");
  console.log("🔍 FOOTBALLMINIVERSE — REFERENTIAL & FOREIGN KEY INTEGRITY AUDIT");
  console.log("================================================================================\n");

  const startTime = performance.now();

  const checks = [
    {
      name: "Player -> Country FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM players p LEFT JOIN countries c ON p."nationalityId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "Club -> Country FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM clubs cl LEFT JOIN countries c ON cl."countryId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "PlayerClub -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM player_clubs pc LEFT JOIN players p ON pc."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "PlayerClub -> Club FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM player_clubs pc LEFT JOIN clubs cl ON pc."clubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Transfer -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM transfers t LEFT JOIN players p ON t."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Transfer -> ToClub FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM transfers t LEFT JOIN clubs cl ON t."toClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "PlayerValuation -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM player_valuations pv LEFT JOIN players p ON pv."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Game -> Competition FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM games g LEFT JOIN competitions c ON g."competitionId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "Game -> HomeClub FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM games g LEFT JOIN clubs cl ON g."homeClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Game -> AwayClub FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM games g LEFT JOIN clubs cl ON g."awayClubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "Appearance -> Game FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM appearances a LEFT JOIN games g ON a."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "Appearance -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM appearances a LEFT JOIN players p ON a."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "Appearance -> Competition FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM appearances a LEFT JOIN competitions c ON a."competitionId" = c.id WHERE c.id IS NULL`,
    },
    {
      name: "GameLineup -> Game FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_lineups gl LEFT JOIN games g ON gl."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "GameLineup -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_lineups gl LEFT JOIN players p ON gl."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "GameLineup -> Club FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_lineups gl LEFT JOIN clubs cl ON gl."clubId" = cl.id WHERE cl.id IS NULL`,
    },
    {
      name: "GameEvent -> Game FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_events ge LEFT JOIN games g ON ge."gameId" = g.id WHERE g.id IS NULL`,
    },
    {
      name: "GameEvent -> Player FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_events ge LEFT JOIN players p ON ge."playerId" = p.id WHERE p.id IS NULL`,
    },
    {
      name: "GameEvent -> Club FK",
      sql: Prisma.sql`SELECT count(*)::text as count FROM game_events ge LEFT JOIN clubs cl ON ge."clubId" = cl.id WHERE cl.id IS NULL`,
    },
  ];

  let allPassed = true;
  for (const c of checks) {
    const res = await db.$queryRaw<Array<{ count: string }>>(c.sql);
    const count = parseInt(res[0]?.count || "0", 10);
    const status = count === 0 ? "✅ 0 orphans (PASS)" : `❌ ${count} orphans (FAIL)`;
    console.log(`  ${c.name.padEnd(35)} : ${status}`);
    if (count > 0) allPassed = false;
  }

  const duration = (performance.now() - startTime).toFixed(1);

  console.log(`\n--------------------------------------------------------------------------------`);
  console.log(
    `Overall Status: ${
      allPassed
        ? `✅ 100% RELATIONAL INTEGRITY VERIFIED across 19 foreign key paths (${duration}ms)`
        : "❌ Integrity issues detected"
    }`
  );
  console.log(`--------------------------------------------------------------------------------\n`);

  await db.$disconnect();

  if (!allPassed) {
    process.exit(1);
  }
}

main().catch(async (err) => {
  console.error("Integrity check error:", err);
  await db.$disconnect();
  process.exit(1);
});
