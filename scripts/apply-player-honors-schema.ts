import { db } from "../server/db/client";
import { Prisma } from "@prisma/client";

async function main() {
  console.log("=== APPLYING PLAYER_HONORS TABLE SCHEMA TO POSTGRESQL ===");

  await db.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS player_honors (
      id TEXT PRIMARY KEY,
      "playerId" TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      "competitionId" TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
      season INTEGER NOT NULL,
      "clubId" TEXT REFERENCES clubs(id) ON DELETE SET NULL,
      "nationalTeamId" TEXT,
      "honorType" TEXT NOT NULL DEFAULT 'WINNER',
      source TEXT NOT NULL DEFAULT 'DERIVED_MATCH_DATA',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "player_honors_playerId_competitionId_season_honorType_key"
      ON player_honors ("playerId", "competitionId", season, "honorType");
  `);

  await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "player_honors_playerId_idx" ON player_honors ("playerId");`);
  await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "player_honors_competitionId_idx" ON player_honors ("competitionId");`);
  await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "player_honors_clubId_idx" ON player_honors ("clubId");`);
  await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "player_honors_honorType_idx" ON player_honors ("honorType");`);

  console.log("✅ player_honors table and indexes successfully created / verified in PostgreSQL!");
  await db.$disconnect();
}

main().catch(async (err) => {
  console.error("Schema migration failed:", err);
  await db.$disconnect();
  process.exit(1);
});
