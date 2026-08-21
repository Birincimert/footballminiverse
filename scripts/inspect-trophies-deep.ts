import { db } from "../server/db/client";
import { Prisma } from "@prisma/client";

async function main() {
  console.log("=== DEEP TROPHY & COMPETITION FORENSIC ===");

  // 1. Check all competition IDs with Final rounds in games
  const compsWithFinals = await db.$queryRaw<Array<{ competitionId: string; finalsCount: bigint; seasons: number[] }>>(
    Prisma.sql`
      SELECT "competitionId", COUNT(*) as "finalsCount", ARRAY_AGG(DISTINCT season ORDER BY season) as seasons
      FROM games
      WHERE round = 'Final'
      GROUP BY "competitionId"
      ORDER BY "finalsCount" DESC
    `
  );
  console.log("\nCompetitions with 'Final' matches in games table:");
  console.table(compsWithFinals);

  // 2. Check Champions League Finals (CL)
  const clFinals = await db.$queryRaw<Array<{
    id: string;
    season: number;
    date: Date;
    homeClubId: string;
    homeClubName: string;
    homeClubGoals: number;
    awayClubId: string;
    awayClubName: string;
    awayClubGoals: number;
    aggregate: string;
  }>>(
    Prisma.sql`
      SELECT g.id, g.season, g.date, g."homeClubId", g."homeClubName", g."homeClubGoals",
             g."awayClubId", g."awayClubName", g."awayClubGoals", g.aggregate
      FROM games g
      WHERE g."competitionId" = 'CL' AND g.round = 'Final'
      ORDER BY g.season ASC
    `
  );
  console.log("\nChampions League (CL) Finals:");
  console.table(clFinals);

  // 3. Check Europa League Finals (EL)
  const elFinals = await db.$queryRaw<Array<{
    id: string;
    season: number;
    date: Date;
    homeClubName: string;
    homeClubGoals: number;
    awayClubName: string;
    awayClubGoals: number;
    aggregate: string;
  }>>(
    Prisma.sql`
      SELECT g.id, g.season, g.date, g."homeClubName", g."homeClubGoals", g."awayClubName", g."awayClubGoals", g.aggregate
      FROM games g
      WHERE g."competitionId" = 'EL' AND g.round = 'Final'
      ORDER BY g.season ASC
    `
  );
  console.log("\nEuropa League (EL) Finals:");
  console.table(elFinals);

  // 4. Check Conference League Finals (UCOL)
  const ucolFinals = await db.$queryRaw<Array<{
    id: string;
    season: number;
    date: Date;
    homeClubName: string;
    homeClubGoals: number;
    awayClubName: string;
    awayClubGoals: number;
    aggregate: string;
  }>>(
    Prisma.sql`
      SELECT g.id, g.season, g.date, g."homeClubName", g."homeClubGoals", g."awayClubName", g."awayClubGoals", g.aggregate
      FROM games g
      WHERE g."competitionId" = 'UCOL' AND g.round = 'Final'
      ORDER BY g.season ASC
    `
  );
  console.log("\nConference League (UCOL) Finals:");
  console.table(ucolFinals);

  // 5. Check World Cup (FIWC), EURO, COPA in games
  const intlTournaments = await db.$queryRaw<Array<{
    id: string;
    competitionId: string;
    season: number;
    round: string;
    date: Date;
    homeClubName: string;
    homeClubGoals: number;
    awayClubName: string;
    awayClubGoals: number;
    aggregate: string;
  }>>(
    Prisma.sql`
      SELECT g.id, g."competitionId", g.season, g.round, g.date, g."homeClubName", g."homeClubGoals", g."awayClubName", g."awayClubGoals", g.aggregate
      FROM games g
      WHERE g."competitionId" IN ('FIWC', 'EURO', 'COPA', 'AFCN', 'AFAC') AND g.round ILIKE '%Final%'
      ORDER BY g."competitionId", g.season ASC
    `
  );
  console.log("\nInternational Tournaments Finals:");
  console.table(intlTournaments);

  // 6. Check club_games for isWin on finals
  const clClubGames = await db.$queryRaw<Array<{
    gameId: string;
    season: number;
    clubId: string;
    isWin: number;
    ownGoals: number;
    opponentGoals: number;
    hosting: string;
  }>>(
    Prisma.sql`
      SELECT cg."gameId", g.season, cg."clubId", cg."isWin", cg."ownGoals", cg."opponentGoals", cg.hosting
      FROM club_games cg
      JOIN games g ON g.id = cg."gameId"
      WHERE g."competitionId" = 'CL' AND g.round = 'Final'
      ORDER BY g.season ASC, cg."isWin" DESC
    `
  );
  console.log("\nCL Club Games winner flags:");
  console.table(clClubGames);

  // 7. Check lineups / appearances in a final (e.g. UCL 2021 or 2022)
  const sampleFinal = clFinals[clFinals.length - 2]; // e.g. 2023 or 2022
  if (sampleFinal) {
    const appearancesInFinal = await db.$queryRaw<Array<{
      playerId: string;
      displayName: string;
      playerClubId: string;
      minutesPlayed: number;
    }>>(
      Prisma.sql`
        SELECT a."playerId", p."displayName", a."playerClubId", a."minutesPlayed"
        FROM appearances a
        JOIN players p ON p.id = a."playerId"
        WHERE a."gameId" = ${sampleFinal.id}
      `
    );
    console.log(`\nAppearances in Final (${sampleFinal.homeClubName} vs ${sampleFinal.awayClubName}, season ${sampleFinal.season}):`, appearancesInFinal.length);
    console.table(appearancesInFinal.slice(0, 15));

    const lineupsInFinal = await db.$queryRaw<Array<{
      playerId: string;
      playerName: string;
      clubId: string;
      type: string;
      position: string;
    }>>(
      Prisma.sql`
        SELECT gl."playerId", gl."playerName", gl."clubId", gl.type, gl.position
        FROM game_lineups gl
        WHERE gl."gameId" = ${sampleFinal.id}
      `
    );
    console.log(`\nLineups in Final:`, lineupsInFinal.length);
    console.table(lineupsInFinal.slice(0, 15));
  }

  // 8. Check domestic league winners derivation capability (standing position or points)
  const leagueStandings = await db.$queryRaw<Array<{
    competitionId: string;
    season: number;
    clubId: string;
    clubName: string;
    points: bigint;
    wins: bigint;
    goalDiff: bigint;
  }>>(
    Prisma.sql`
      SELECT g."competitionId", g.season, cg."clubId", c.name as "clubName",
             SUM(CASE WHEN cg."isWin" = 1 THEN 3 WHEN cg."ownGoals" = cg."opponentGoals" THEN 1 ELSE 0 END) as points,
             SUM(CASE WHEN cg."isWin" = 1 THEN 1 ELSE 0 END) as wins,
             SUM(cg."ownGoals" - cg."opponentGoals") as "goalDiff"
      FROM club_games cg
      JOIN games g ON g.id = cg."gameId"
      JOIN clubs c ON c.id = cg."clubId"
      WHERE g."competitionId" IN ('GB1', 'ES1', 'IT1', 'L1', 'FR1', 'TR1') AND g.season = 2023
      GROUP BY g."competitionId", g.season, cg."clubId", c.name
      ORDER BY g."competitionId", points DESC, "goalDiff" DESC
    `
  );
  console.log("\nSample 2023 Domestic League Champions calculated from match results:");
  const leagueWinnersMap = new Map<string, any>();
  for (const row of leagueStandings) {
    if (!leagueWinnersMap.has(row.competitionId)) {
      leagueWinnersMap.set(row.competitionId, row);
    }
  }
  console.table(Array.from(leagueWinnersMap.values()));

  await db.$disconnect();
}

main().catch(console.error);
