import { db } from "../server/db/client";
import { Prisma } from "@prisma/client";

async function main() {
  console.log("=== FORENSIC TROPHY & HONORS ANALYSIS ===");

  // 1. Check trophiesWon column in players
  const totalPlayers = await db.player.count();
  const withTrophies = await db.$queryRaw<Array<{ count: bigint }>>(
    Prisma.sql`SELECT count(*) as count FROM players WHERE array_length("trophiesWon", 1) > 0`
  );
  console.log(`Total Players: ${totalPlayers}`);
  console.log(`Players with trophiesWon non-empty: ${withTrophies[0]?.count}`);

  // 2. Check sample of trophiesWon if any exist
  const sampleTrophies = await db.$queryRaw<Array<{ id: string; displayName: string; trophiesWon: string[] }>>(
    Prisma.sql`SELECT id, "displayName", "trophiesWon" FROM players WHERE array_length("trophiesWon", 1) > 0 LIMIT 10`
  );
  console.log("Sample trophiesWon:", sampleTrophies);

  // 3. Inspect competitions
  const competitions = await db.competition.findMany({
    select: { id: true, name: true, type: true, subType: true, countryName: true, isMajorNationalLeague: true, confederation: true }
  });
  console.log(`\nTotal Competitions: ${competitions.length}`);
  console.log(competitions);

  // 4. Check games and seasons for competitions
  const gamesSummary = await db.$queryRaw<Array<{ competitionId: string; minSeason: number; maxSeason: number; gameCount: bigint; rounds: string[] }>>(
    Prisma.sql`
      SELECT "competitionId", MIN(season) as "minSeason", MAX(season) as "maxSeason", COUNT(*) as "gameCount",
             ARRAY_AGG(DISTINCT round) FILTER (WHERE round IS NOT NULL) as rounds
      FROM games
      GROUP BY "competitionId"
      ORDER BY "gameCount" DESC
    `
  );
  console.log("\nGames Summary by Competition:");
  console.log(gamesSummary.slice(0, 30));

  // 5. Check Cup Finals / Tournament finals in games
  const finalsSample = await db.$queryRaw<Array<{ id: string; competitionId: string; season: number; round: string; date: Date; homeClubName: string; awayClubName: string; homeClubGoals: number; awayClubGoals: number; aggregate: string }>>(
    Prisma.sql`
      SELECT id, "competitionId", season, round, date, "homeClubName", "awayClubName", "homeClubGoals", "awayClubGoals", aggregate
      FROM games
      WHERE round ILIKE '%Final%' OR round ILIKE '%final%'
      ORDER BY "competitionId", season DESC
      LIMIT 25
    `
  );
  console.log("\nFinals Sample:", finalsSample);

  await db.$disconnect();
}

main().catch(console.error);
