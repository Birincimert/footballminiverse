/**
 * Ultra Fast Deterministic Player Honors Derivation Pipeline
 * Optimized indexed queries + fast memory joining
 */

import { db } from "../server/db/client";
import { Prisma } from "@prisma/client";
import crypto from "node:crypto";

async function main() {
  console.log("\n================================================================================");
  console.log("🏆 FOOTBALLMINIVERSE — FAST DETERMINISTIC PLAYER HONORS PIPELINE");
  console.log("================================================================================\n");

  const startTime = performance.now();

  // 1. Capture Pre-Migration Counts
  const [prePlayers, preClubs, preCompetitions, prePlayerClubs] = await Promise.all([
    db.player.count(),
    db.club.count(),
    db.competition.count(),
    db.playerClub.count(),
  ]);

  console.log("📊 Pre-Migration Entity Counts:");
  console.log(`   - Players:        ${prePlayers.toLocaleString()}`);
  console.log(`   - Clubs:          ${preClubs.toLocaleString()}`);
  console.log(`   - Competitions:   ${preCompetitions.toLocaleString()}`);
  console.log(`   - PlayerClubs:    ${prePlayerClubs.toLocaleString()}`);
  console.log("");

  const tournamentComps = [
    "CL", "EL", "UCOL", "USC",
    "FIWC", "EURO", "COPA", "AFCN", "AFAC",
    "FAC", "CDR", "CIT", "DFB", "NLP", "SFA", "GRP", "DKP", "RUP", "UKRP",
    "DFL", "GBCS", "FRCH", "SCI", "SUC", "POSU", "NLSC", "BESC", "RUSS"
  ];

  const leagueComps = ["GB1", "ES1", "IT1", "L1", "FR1", "TR1", "NL1", "PO1", "BE1", "RU1", "SC1", "GR1", "DK1", "UKR1"];

  // 2. Fetch Cup Finals
  console.log("🔍 [1/4] Extracting tournament finals and winners...");
  const finalGames = await db.$queryRaw<Array<{
    gameId: string;
    competitionId: string;
    season: number;
    winnerClubId: string | null;
  }>>(
    Prisma.sql`
      SELECT g.id as "gameId", g."competitionId", g.season,
             COALESCE(
               cg_win."clubId",
               CASE
                 WHEN g."homeClubGoals" > g."awayClubGoals" THEN g."homeClubId"
                 WHEN g."awayClubGoals" > g."homeClubGoals" THEN g."awayClubId"
                 ELSE NULL
               END
             ) as "winnerClubId"
      FROM games g
      LEFT JOIN club_games cg_win ON cg_win."gameId" = g.id AND cg_win."isWin" = 1
      WHERE g."competitionId" = ANY(${tournamentComps}::text[])
        AND (g.round = 'Final' OR (g.round ILIKE '%Final%' AND g.round NOT ILIKE '%Semi%' AND g.round NOT ILIKE '%Quarter%' AND g.round NOT ILIKE '%Eighth%' AND g.round NOT ILIKE '%16%'))
    `
  );

  const validFinals = finalGames.filter((f) => f.winnerClubId != null) as Array<{
    gameId: string;
    competitionId: string;
    season: number;
    winnerClubId: string;
  }>;
  console.log(`   Found ${validFinals.length} finals with definitive winners.`);

  // Winning club lookup: comp_season -> winnerClubId
  const winnerMap = new Map<string, string>();
  const finalGameIds: string[] = [];
  const finalGameToWinner = new Map<string, { compId: string; season: number; winnerClubId: string }>();

  for (const f of validFinals) {
    winnerMap.set(`${f.competitionId}_${f.season}`, f.winnerClubId);
    if (f.competitionId === "CL") winnerMap.set(`CLQ_${f.season}`, f.winnerClubId);
    if (f.competitionId === "EL") winnerMap.set(`ELQ_${f.season}`, f.winnerClubId);
    if (f.competitionId === "UCOL") winnerMap.set(`ECLQ_${f.season}`, f.winnerClubId);

    finalGameIds.push(f.gameId);
    finalGameToWinner.set(f.gameId, { compId: f.competitionId, season: f.season, winnerClubId: f.winnerClubId });
  }

  // 3. Fetch Domestic League Champions
  console.log("🔍 [2/4] Computing domestic league champions...");
  const leagueStandings = await db.$queryRaw<Array<{
    competitionId: string;
    season: number;
    clubId: string;
    points: bigint;
    goalDiff: bigint;
    wins: bigint;
  }>>(
    Prisma.sql`
      SELECT g."competitionId", g.season, cg."clubId",
             SUM(CASE WHEN cg."isWin" = 1 THEN 3 WHEN cg."ownGoals" = cg."opponentGoals" THEN 1 ELSE 0 END) as points,
             SUM(cg."ownGoals" - cg."opponentGoals") as "goalDiff",
             SUM(CASE WHEN cg."isWin" = 1 THEN 1 ELSE 0 END) as wins
      FROM club_games cg
      JOIN games g ON g.id = cg."gameId"
      WHERE g."competitionId" = ANY(${leagueComps}::text[])
      GROUP BY g."competitionId", g.season, cg."clubId"
      ORDER BY g."competitionId", g.season, points DESC, "goalDiff" DESC, wins DESC
    `
  );

  const leagueChampionsMap = new Map<string, string>();
  for (const row of leagueStandings) {
    const key = `${row.competitionId}_${row.season}`;
    if (!leagueChampionsMap.has(key)) {
      leagueChampionsMap.set(key, row.clubId);
      winnerMap.set(key, row.clubId);
    }
  }
  console.log(`   Computed ${leagueChampionsMap.size} league champions.`);

  // 4. Fetch Final Lineups
  console.log("🔍 [3/4] Fetching final match lineups...");
  const finalLineups = await db.gameLineup.findMany({
    where: {
      gameId: { in: finalGameIds },
    },
    select: {
      playerId: true,
      gameId: true,
      clubId: true,
    },
  });

  const honorsMap = new Map<string, {
    playerId: string;
    competitionId: string;
    season: number;
    clubId: string | null;
    honorType: string;
    source: string;
  }>();

  for (const fl of finalLineups) {
    const finalInfo = finalGameToWinner.get(fl.gameId);
    if (finalInfo && fl.clubId === finalInfo.winnerClubId) {
      const key = `${fl.playerId}_${finalInfo.compId}_${finalInfo.season}_WINNER`;
      if (!honorsMap.has(key)) {
        honorsMap.set(key, {
          playerId: fl.playerId,
          competitionId: finalInfo.compId,
          season: finalInfo.season,
          clubId: finalInfo.winnerClubId,
          honorType: "WINNER",
          source: "DERIVED_MATCH_FINAL",
        });
      }
    }
  }
  console.log(`   Extracted ${honorsMap.size} winner honors from finals lineups.`);

  // 5. Query Appearances for Champions
  console.log("🔍 [4/4] Fetching champion appearances across competitions...");
  const allTargetComps = [...tournamentComps, "CLQ", "ELQ", "ECLQ", ...leagueComps];

  const appearances = await db.$queryRaw<Array<{
    playerId: string;
    competitionId: string;
    season: number;
    playerClubId: string;
  }>>(
    Prisma.sql`
      SELECT a."playerId", g."competitionId", g.season, a."playerClubId"
      FROM appearances a
      JOIN games g ON g.id = a."gameId"
      WHERE g."competitionId" = ANY(${allTargetComps}::text[])
    `
  );

  console.log(`   Filtering ${appearances.length.toLocaleString()} appearances against winners...`);
  for (const app of appearances) {
    const winnerClub = winnerMap.get(`${app.competitionId}_${app.season}`);
    if (winnerClub && app.playerClubId === winnerClub) {
      const normalizedComp =
        app.competitionId === "CLQ" ? "CL" :
        app.competitionId === "ELQ" ? "EL" :
        app.competitionId === "ECLQ" ? "UCOL" :
        app.competitionId;

      const isLeague = leagueComps.includes(normalizedComp);
      const key = `${app.playerId}_${normalizedComp}_${app.season}_WINNER`;
      if (!honorsMap.has(key)) {
        honorsMap.set(key, {
          playerId: app.playerId,
          competitionId: normalizedComp,
          season: app.season,
          clubId: app.playerClubId,
          honorType: "WINNER",
          source: isLeague ? "DERIVED_LEAGUE_STANDINGS" : "DERIVED_MATCH_FINAL",
        });
      }
    }
  }

  const allHonors = Array.from(honorsMap.values());
  console.log(`\n📦 Total unique player honors generated: ${allHonors.length.toLocaleString()}!`);

  // 6. Fast Bulk Insert into player_honors
  console.log("💾 Inserting honors into PostgreSQL in batches...");
  const BATCH_SIZE = 1000;
  for (let i = 0; i < allHonors.length; i += BATCH_SIZE) {
    const batch = allHonors.slice(i, i + BATCH_SIZE);
    const valueTuples = batch.map((h) => {
      const uuid = `'${crypto.randomUUID()}'`;
      const pId = `'${h.playerId.replace(/'/g, "''")}'`;
      const cId = `'${h.competitionId.replace(/'/g, "''")}'`;
      const s = h.season;
      const clId = h.clubId ? `'${h.clubId.replace(/'/g, "''")}'` : "NULL";
      const hType = `'${h.honorType.replace(/'/g, "''")}'`;
      const src = `'${h.source.replace(/'/g, "''")}'`;
      return `(${uuid}, ${pId}, ${cId}, ${s}, ${clId}, NULL, ${hType}, ${src}, NOW(), NOW())`;
    });

    await db.$executeRawUnsafe(`
      INSERT INTO player_honors (
        id, "playerId", "competitionId", season, "clubId", "nationalTeamId", "honorType", source, "createdAt", "updatedAt"
      )
      VALUES ${valueTuples.join(",\n")}
      ON CONFLICT ("playerId", "competitionId", season, "honorType") DO NOTHING;
    `);
    console.log(`   Batch ${Math.floor(i / BATCH_SIZE) + 1} / ${Math.ceil(allHonors.length / BATCH_SIZE)} inserted.`);
  }
  console.log("   ✅ All player honors inserted into player_honors!");

  // 7. Sync players.trophiesWon (only for players with honors)
  console.log("\n🔄 Syncing players.trophiesWon array...");
  await db.$executeRawUnsafe(`
    UPDATE players p
    SET "trophiesWon" = sub.trophies
    FROM (
      SELECT "playerId", ARRAY_AGG(DISTINCT "competitionId" ORDER BY "competitionId") as trophies
      FROM player_honors
      WHERE "honorType" = 'WINNER'
      GROUP BY "playerId"
    ) sub
    WHERE p.id = sub."playerId";
  `);

  const totalHonorsCount = await db.playerHonor.count();
  const playersWithTrophiesCount = await db.$queryRaw<Array<{ cnt: bigint }>>(
    Prisma.sql`SELECT COUNT(*) as cnt FROM players WHERE array_length("trophiesWon", 1) > 0`
  );

  // 8. Verify 0 Data Loss
  const [postPlayers, postClubs, postCompetitions, postPlayerClubs] = await Promise.all([
    db.player.count(),
    db.club.count(),
    db.competition.count(),
    db.playerClub.count(),
  ]);

  const duration = ((performance.now() - startTime) / 1000).toFixed(2);

  console.log("\n================================================================================");
  console.log("✅ PLAYER HONORS DERIVATION COMPLETE");
  console.log("================================================================================");
  console.log(`⏱️  Duration:                       ${duration}s`);
  console.log(`🏆 Total Player Honor Rows Created: ${totalHonorsCount.toLocaleString()}`);
  console.log(`👤 Players with Trophies Won:       ${Number(playersWithTrophiesCount[0]?.cnt || 0).toLocaleString()}`);
  console.log("");
  console.log("🛡️  Zero Data Loss Verification:");
  console.log(`   - Players:        ${prePlayers} -> ${postPlayers} (${postPlayers === prePlayers ? "✅ PASS" : "❌ FAIL"})`);
  console.log(`   - Clubs:          ${preClubs} -> ${postClubs} (${postClubs === preClubs ? "✅ PASS" : "❌ FAIL"})`);
  console.log(`   - Competitions:   ${preCompetitions} -> ${postCompetitions} (${postCompetitions === preCompetitions ? "✅ PASS" : "❌ FAIL"})`);
  console.log(`   - PlayerClubs:    ${prePlayerClubs} -> ${postPlayerClubs} (${postPlayerClubs === prePlayerClubs ? "✅ PASS" : "❌ FAIL"})`);
  console.log("================================================================================\n");

  await db.$disconnect();
}

main().catch(async (err) => {
  console.error("Honors derivation failed:", err);
  await db.$disconnect();
  process.exit(1);
});
