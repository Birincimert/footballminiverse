/**
 * CLI Script: Data Platform Health & Entity Statistics
 * Usage: npx tsx scripts/data-stats.ts
 */

import { PrismaDataReleaseRepository } from "../features/football-data";
import { Prisma } from "@prisma/client";
import { db } from "../server/db/client";

async function main() {
  console.log(`\n======================================================`);
  console.log(`📊 FootballMiniverse Data Platform Statistics`);
  console.log(`======================================================\n`);

  const releaseRepo = new PrismaDataReleaseRepository(db);

  try {
    const [
      competitionsCount,
      countriesCount,
      nationalTeamsCount,
      clubsCount,
      playersCount,
      playerClubsCount,
      playerNatTeamsCount,
      transfersCount,
      valuationsCount,
      gamesCount,
      clubGamesCount,
      appearancesCount,
      eventsCount,
      lineupsCount,
      latestRelease,
    ] = await Promise.all([
      db.competition.count(),
      db.country.count(),
      db.nationalTeam.count(),
      db.club.count(),
      db.player.count(),
      db.playerClub.count(),
      db.playerNationalTeam.count(),
      db.transfer.count(),
      db.playerValuation.count(),
      db.game.count(),
      db.clubGame.count(),
      db.appearance.count(),
      db.gameEvent.count(),
      db.gameLineup.count(),
      releaseRepo.getLatestActive(),
    ]);

    // Query database size
    let dbSizeStr = "Unknown";
    try {
      const dbSizeRes = await db.$queryRaw<Array<{ size: string }>>(
        Prisma.sql`SELECT pg_size_pretty(pg_database_size(current_database())) as size`
      );
      if (dbSizeRes && dbSizeRes[0] && dbSizeRes[0].size) {
        dbSizeStr = dbSizeRes[0].size;
      }
    } catch {}

    const totalRecords =
      competitionsCount +
      countriesCount +
      nationalTeamsCount +
      clubsCount +
      playersCount +
      playerClubsCount +
      playerNatTeamsCount +
      transfersCount +
      valuationsCount +
      gamesCount +
      clubGamesCount +
      appearancesCount +
      eventsCount +
      lineupsCount;

    console.log(`📈 Entity Counts in PostgreSQL across all 12 Tables:`);
    console.log(`   - 🏆 Competitions:        ${competitionsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🌐 Countries:           ${countriesCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🌍 National Teams:      ${nationalTeamsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🛡️ Clubs (all):         ${clubsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 👤 Players:             ${playersCount.toLocaleString().padStart(10)}`);
    console.log(`   - 👥 Player-Clubs:        ${playerClubsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🏅 Player-Nat-Teams:    ${playerNatTeamsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🔄 Transfers:           ${transfersCount.toLocaleString().padStart(10)}`);
    console.log(`   - 📈 Player Valuations:   ${valuationsCount.toLocaleString().padStart(10)}`);
    console.log(`   - ⚽ Games (Matches):     ${gamesCount.toLocaleString().padStart(10)}`);
    console.log(`   - 🏟️ Club Games:          ${clubGamesCount.toLocaleString().padStart(10)}`);
    console.log(`   - ⏱️ Match Appearances:   ${appearancesCount.toLocaleString().padStart(10)}`);
    console.log(`   - ⚡ Game Events:         ${eventsCount.toLocaleString().padStart(10)}`);
    console.log(`   - 📋 Game Lineups:        ${lineupsCount.toLocaleString().padStart(10)}`);
    console.log(`   -------------------------------------------`);
    console.log(`   📦 Total Database Rows:   ${totalRecords.toLocaleString().padStart(10)}`);
    console.log(`   💾 Database Disk Size:    ${dbSizeStr.padStart(10)}`);

    console.log(`\n📦 Active Release Information:`);
    if (latestRelease) {
      console.log(`   - Version:       ${latestRelease.version}`);
      console.log(`   - Data Date:     ${latestRelease.dataDate.toLocaleDateString()}`);
      console.log(`   - Provider:      ${latestRelease.sourceProvider}`);
      console.log(`   - Status:        ${latestRelease.status}`);
      console.log(`   - Checksum:      ${latestRelease.checksum || "N/A"}`);
      console.log(`   - Notes:         ${latestRelease.notes || "N/A"}`);
    } else {
      console.log(`   - No active release is currently published.`);
    }
    console.log("");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`❌ Failed to retrieve database statistics: ${msg}`);
  } finally {
    try {
      await db.$disconnect();
    } catch {}
  }
}

main();
