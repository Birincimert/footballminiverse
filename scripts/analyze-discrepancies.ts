import { createReadStream } from "fs";
import { resolve, join } from "path";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { Pool } from "pg";
import * as dotenv from "dotenv";

dotenv.config();

const dataDir = resolve(process.cwd(), "data/raw/2026.08.05-tm");
const connStr =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public";
const pool = new Pool({ connectionString: connStr, max: 10 });

async function iterateCsvGz(
  filePath: string,
  onRow: (row: Record<string, string>, index: number) => void
): Promise<number> {
  return new Promise((resolvePromise, rejectPromise) => {
    let count = 0;
    const parser = parse({
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      relax_quotes: true,
    });

    const stream = createReadStream(filePath)
      .pipe(createGunzip())
      .pipe(parser);

    stream.on("data", (row: Record<string, string>) => {
      count++;
      onRow(row, count);
    });

    stream.on("end", () => resolvePromise(count));
    stream.on("error", (err) => rejectPromise(err));
  });
}

async function analyze() {
  console.log("==================================================");
  console.log("🔍 Deep Discrepancy & Root Cause Analysis Engine");
  console.log("==================================================\n");

  const client = await pool.connect();
  try {
    // 1. Fetch DB ID Sets
    console.log("📥 Loading known IDs from PostgreSQL database...");
    
    const dbCompetitions = new Set<string>(
      (await client.query(`SELECT id FROM competitions`)).rows.map((r) => r.id)
    );
    const dbClubs = new Set<string>(
      (await client.query(`SELECT id FROM clubs`)).rows.map((r) => r.id)
    );
    const dbPlayers = new Set<string>(
      (await client.query(`SELECT id FROM players`)).rows.map((r) => r.id)
    );
    const dbGames = new Set<string>(
      (await client.query(`SELECT id FROM games`)).rows.map((r) => r.id)
    );
    const dbCountries = new Set<string>(
      (await client.query(`SELECT id FROM countries`)).rows.map((r) => r.id)
    );
    const dbNationalTeams = new Set<string>(
      (await client.query(`SELECT id FROM national_teams`)).rows.map((r) => r.id)
    );

    console.log(`  - DB Competitions: ${dbCompetitions.size}`);
    console.log(`  - DB Clubs: ${dbClubs.size}`);
    console.log(`  - DB Players: ${dbPlayers.size}`);
    console.log(`  - DB Games: ${dbGames.size}`);
    console.log(`  - DB Countries: ${dbCountries.size}`);
    console.log(`  - DB National Teams: ${dbNationalTeams.size}`);
    console.log();

    // 2. Analyze Competitions
    console.log("--- 🏆 Analyzing Competitions ---");
    let compCsvCount = 0;
    const compMissingInDb: any[] = [];
    compCsvCount = await iterateCsvGz(join(dataDir, "competitions.csv.gz"), (r) => {
      const id = String(r.competition_id || r.id).trim();
      if (!dbCompetitions.has(id)) {
        compMissingInDb.push(r);
      }
    });
    console.log(`CSV Rows: ${compCsvCount}, DB Rows: ${dbCompetitions.size}, Missing: ${compMissingInDb.length}`);

    // 3. Analyze Games
    console.log("\n--- ⚽ Analyzing Games ---");
    let gameCsvCount = 0;
    const gameMissingReasons = {
      missingCompetition: 0,
      missingHomeClub: 0,
      missingAwayClub: 0,
      duplicateIdInCsv: 0,
      other: 0,
    };
    const missingCompIds = new Set<string>();
    const missingCompCounts: Record<string, number> = {};
    const missingClubIds = new Set<string>();
    const seenGameIds = new Set<string>();
    const missingGamesSample: any[] = [];

    gameCsvCount = await iterateCsvGz(join(dataDir, "games.csv.gz"), (r) => {
      const id = String(r.game_id || r.id).trim();
      const compId = String(r.competition_id).trim();
      const homeClubId = String(r.home_club_id).trim();
      const awayClubId = String(r.away_club_id).trim();

      if (seenGameIds.has(id)) {
        gameMissingReasons.duplicateIdInCsv++;
      }
      seenGameIds.add(id);

      if (!dbGames.has(id)) {
        if (!dbCompetitions.has(compId)) {
          gameMissingReasons.missingCompetition++;
          missingCompIds.add(compId);
          missingCompCounts[compId] = (missingCompCounts[compId] || 0) + 1;
        }
        if (!dbClubs.has(homeClubId)) {
          gameMissingReasons.missingHomeClub++;
          missingClubIds.add(homeClubId);
        }
        if (!dbClubs.has(awayClubId)) {
          gameMissingReasons.missingAwayClub++;
          missingClubIds.add(awayClubId);
        }
        if (dbCompetitions.has(compId) && dbClubs.has(homeClubId) && dbClubs.has(awayClubId)) {
          gameMissingReasons.other++;
        }
        if (missingGamesSample.length < 5) {
          missingGamesSample.push({ id, compId, homeClubId, awayClubId, round: r.round, season: r.season, url: r.url });
        }
      }
    });

    console.log(`CSV Rows: ${gameCsvCount}, DB Rows: ${dbGames.size}, Missing: ${gameCsvCount - dbGames.size}`);
    console.log(`Missing breakdown:`, gameMissingReasons);
    console.log(`Missing Competitions frequency:`, missingCompCounts);
    console.log(`Missing Clubs referenced in games:`, Array.from(missingClubIds));
    console.log(`Sample missing games:`, missingGamesSample);

    // 4. Analyze Club Games
    console.log("\n--- 🏟️ Analyzing Club Games ---");
    let clubGameCsvCount = 0;
    const clubGameMissingReasons = {
      gameNotInDb: 0,
      clubNotInDb: 0,
      bothNotInDb: 0,
      duplicateInCsv: 0,
      other: 0,
    };
    const seenClubGameKeys = new Set<string>();

    clubGameCsvCount = await iterateCsvGz(join(dataDir, "club_games.csv.gz"), (r) => {
      const gameId = String(r.game_id).trim();
      const clubId = String(r.club_id).trim();
      const key = `${gameId}-${clubId}`;

      if (seenClubGameKeys.has(key)) {
        clubGameMissingReasons.duplicateInCsv++;
      }
      seenClubGameKeys.add(key);

      const hasGame = dbGames.has(gameId);
      const hasClub = dbClubs.has(clubId);

      if (!hasGame && !hasClub) {
        clubGameMissingReasons.bothNotInDb++;
      } else if (!hasGame) {
        clubGameMissingReasons.gameNotInDb++;
      } else if (!hasClub) {
        clubGameMissingReasons.clubNotInDb++;
      }
    });

    const dbClubGamesCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM club_games`)).rows[0].count,
      10
    );
    console.log(`CSV Rows: ${clubGameCsvCount}, DB Rows: ${dbClubGamesCount}, Missing: ${clubGameCsvCount - dbClubGamesCount}`);
    console.log(`Missing breakdown:`, clubGameMissingReasons);

    // 5. Analyze Appearances
    console.log("\n--- ⏱️ Analyzing Appearances ---");
    let appCsvCount = 0;
    const appMissingReasons = {
      gameNotInDbOnly: 0,
      playerNotInDbOnly: 0,
      competitionNotInDbOnly: 0,
      gameAndPlayerNotInDb: 0,
      gameAndCompNotInDb: 0,
      playerAndCompNotInDb: 0,
      allThreeNotInDb: 0,
      duplicateIdInCsv: 0,
      other: 0,
    };
    const seenAppIds = new Set<string>();
    const missingAppPlayers = new Set<string>();
    const missingAppComps = new Set<string>();
    const missingAppGames = new Set<string>();

    appCsvCount = await iterateCsvGz(join(dataDir, "appearances.csv.gz"), (r, idx) => {
      const id = String(r.appearance_id || `${r.game_id}-${r.player_id}-${idx}`).trim();
      const gameId = String(r.game_id).trim();
      const playerId = String(r.player_id).trim();
      const compId = String(r.competition_id).trim();

      if (seenAppIds.has(id)) {
        appMissingReasons.duplicateIdInCsv++;
      }
      seenAppIds.add(id);

      const hasGame = dbGames.has(gameId);
      const hasPlayer = dbPlayers.has(playerId);
      const hasComp = dbCompetitions.has(compId);

      if (!hasGame || !hasPlayer || !hasComp) {
        if (!hasGame) missingAppGames.add(gameId);
        if (!hasPlayer) missingAppPlayers.add(playerId);
        if (!hasComp) missingAppComps.add(compId);

        if (!hasGame && hasPlayer && hasComp) appMissingReasons.gameNotInDbOnly++;
        else if (hasGame && !hasPlayer && hasComp) appMissingReasons.playerNotInDbOnly++;
        else if (hasGame && hasPlayer && !hasComp) appMissingReasons.competitionNotInDbOnly++;
        else if (!hasGame && !hasPlayer && hasComp) appMissingReasons.gameAndPlayerNotInDb++;
        else if (!hasGame && hasPlayer && !hasComp) appMissingReasons.gameAndCompNotInDb++;
        else if (hasGame && !hasPlayer && !hasComp) appMissingReasons.playerAndCompNotInDb++;
        else if (!hasGame && !hasPlayer && !hasComp) appMissingReasons.allThreeNotInDb++;
      }
    });

    const dbAppearancesCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM appearances`)).rows[0].count,
      10
    );
    console.log(`CSV Rows: ${appCsvCount}, DB Rows: ${dbAppearancesCount}, Missing: ${appCsvCount - dbAppearancesCount}`);
    console.log(`Missing breakdown:`, appMissingReasons);
    console.log(`Unique missing players in appearances: ${missingAppPlayers.size}`);
    console.log(`Unique missing games in appearances: ${missingAppGames.size}`);
    console.log(`Unique missing competitions in appearances: ${missingAppComps.size} (${Array.from(missingAppComps)})`);

    // 6. Analyze Game Events
    console.log("\n--- ⚡ Analyzing Game Events ---");
    let eventCsvCount = 0;
    const eventMissingReasons = {
      gameNotInDbOnly: 0,
      playerNotInDbOnly: 0,
      clubNotInDbOnly: 0,
      gameAndPlayerNotInDb: 0,
      gameAndClubNotInDb: 0,
      playerAndClubNotInDb: 0,
      allThreeNotInDb: 0,
      duplicateIdInCsv: 0,
      other: 0,
    };
    const missingEventPlayers = new Set<string>();
    const missingEventClubs = new Set<string>();
    const missingEventGames = new Set<string>();
    const seenEventIds = new Set<string>();

    eventCsvCount = await iterateCsvGz(join(dataDir, "game_events.csv.gz"), (r, idx) => {
      const id = String(r.game_event_id || `${r.game_id}-${idx}`).trim();
      const gameId = String(r.game_id).trim();
      const clubId = String(r.club_id).trim();
      const playerId = String(r.player_id).trim();

      if (seenEventIds.has(id)) {
        eventMissingReasons.duplicateIdInCsv++;
      }
      seenEventIds.add(id);

      const hasGame = dbGames.has(gameId);
      const hasClub = dbClubs.has(clubId);
      const hasPlayer = dbPlayers.has(playerId);

      if (!hasGame || !hasClub || !hasPlayer) {
        if (!hasGame) missingEventGames.add(gameId);
        if (!hasClub) missingEventClubs.add(clubId);
        if (!hasPlayer) missingEventPlayers.add(playerId);

        if (!hasGame && hasClub && hasPlayer) eventMissingReasons.gameNotInDbOnly++;
        else if (hasGame && !hasClub && hasPlayer) eventMissingReasons.clubNotInDbOnly++;
        else if (hasGame && hasClub && !hasPlayer) eventMissingReasons.playerNotInDbOnly++;
        else if (!hasGame && !hasClub && hasPlayer) eventMissingReasons.gameAndClubNotInDb++;
        else if (!hasGame && hasClub && !hasPlayer) eventMissingReasons.gameAndPlayerNotInDb++;
        else if (hasGame && !hasClub && !hasPlayer) eventMissingReasons.playerAndClubNotInDb++;
        else if (!hasGame && !hasClub && !hasPlayer) eventMissingReasons.allThreeNotInDb++;
      }
    });

    const dbEventsCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM game_events`)).rows[0].count,
      10
    );
    console.log(`CSV Rows: ${eventCsvCount}, DB Rows: ${dbEventsCount}, Missing: ${eventCsvCount - dbEventsCount}`);
    console.log(`Missing breakdown:`, eventMissingReasons);
    console.log(`Unique missing players in events: ${missingEventPlayers.size}`);
    console.log(`Unique missing clubs in events: ${missingEventClubs.size}`);
    console.log(`Unique missing games in events: ${missingEventGames.size}`);

    // 7. Analyze Game Lineups
    console.log("\n--- 📋 Analyzing Game Lineups ---");
    let lineupCsvCount = 0;
    const lineupMissingReasons = {
      gameNotInDbOnly: 0,
      playerNotInDbOnly: 0,
      clubNotInDbOnly: 0,
      gameAndPlayerNotInDb: 0,
      gameAndClubNotInDb: 0,
      playerAndClubNotInDb: 0,
      allThreeNotInDb: 0,
      duplicateIdInCsv: 0,
      other: 0,
    };
    const missingLineupPlayers = new Set<string>();
    const missingLineupClubs = new Set<string>();
    const missingLineupGames = new Set<string>();
    const seenLineupIds = new Set<string>();

    lineupCsvCount = await iterateCsvGz(join(dataDir, "game_lineups.csv.gz"), (r, idx) => {
      const id = String(r.game_lineups_id || `${r.game_id}-${r.player_id}-${idx}`).trim();
      const gameId = String(r.game_id).trim();
      const clubId = String(r.club_id).trim();
      const playerId = String(r.player_id).trim();

      if (seenLineupIds.has(id)) {
        lineupMissingReasons.duplicateIdInCsv++;
      }
      seenLineupIds.add(id);

      const hasGame = dbGames.has(gameId);
      const hasClub = dbClubs.has(clubId);
      const hasPlayer = dbPlayers.has(playerId);

      if (!hasGame || !hasClub || !hasPlayer) {
        if (!hasGame) missingLineupGames.add(gameId);
        if (!hasClub) missingLineupClubs.add(clubId);
        if (!hasPlayer) missingLineupPlayers.add(playerId);

        if (!hasGame && hasClub && hasPlayer) lineupMissingReasons.gameNotInDbOnly++;
        else if (hasGame && !hasClub && hasPlayer) lineupMissingReasons.clubNotInDbOnly++;
        else if (hasGame && hasClub && !hasPlayer) lineupMissingReasons.playerNotInDbOnly++;
        else if (!hasGame && !hasClub && hasPlayer) lineupMissingReasons.gameAndClubNotInDb++;
        else if (!hasGame && hasClub && !hasPlayer) lineupMissingReasons.gameAndPlayerNotInDb++;
        else if (hasGame && !hasClub && !hasPlayer) lineupMissingReasons.playerAndClubNotInDb++;
        else if (!hasGame && !hasClub && !hasPlayer) lineupMissingReasons.allThreeNotInDb++;
      }
    });

    const dbLineupsCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM game_lineups`)).rows[0].count,
      10
    );
    console.log(`CSV Rows: ${lineupCsvCount}, DB Rows: ${dbLineupsCount}, Missing: ${lineupCsvCount - dbLineupsCount}`);
    console.log(`Missing breakdown:`, lineupMissingReasons);
    console.log(`Unique missing players in lineups: ${missingLineupPlayers.size}`);
    console.log(`Unique missing clubs in lineups: ${missingLineupClubs.size}`);
    console.log(`Unique missing games in lineups: ${missingLineupGames.size}`);

    // Check why players exist in events/lineups but not players.csv
    console.log("\n--- 👤 Investigating Missing Players / Competitions / Clubs ---");
    const rawPlayerIds = new Set<string>();
    await iterateCsvGz(join(dataDir, "players.csv.gz"), (r) => {
      rawPlayerIds.add(String(r.player_id || r.id).trim());
    });
    console.log(`Total players in players.csv.gz: ${rawPlayerIds.size}`);
    console.log(`Total players in DB: ${dbPlayers.size}`);
    
    // Check missing event players
    let missingEventPlayersInCsv = 0;
    let missingEventPlayersNotInCsv = 0;
    for (const pId of missingEventPlayers) {
      if (rawPlayerIds.has(pId)) missingEventPlayersInCsv++;
      else missingEventPlayersNotInCsv++;
    }
    console.log(`Missing event players (${missingEventPlayers.size}): in players.csv = ${missingEventPlayersInCsv}, NOT in players.csv = ${missingEventPlayersNotInCsv}`);

    // Check missing lineup players
    let missingLineupPlayersInCsv = 0;
    let missingLineupPlayersNotInCsv = 0;
    for (const pId of missingLineupPlayers) {
      if (rawPlayerIds.has(pId)) missingLineupPlayersInCsv++;
      else missingLineupPlayersNotInCsv++;
    }
    console.log(`Missing lineup players (${missingLineupPlayers.size}): in players.csv = ${missingLineupPlayersInCsv}, NOT in players.csv = ${missingLineupPlayersNotInCsv}`);

    // Check missing appearance players
    let missingAppPlayersInCsv = 0;
    let missingAppPlayersNotInCsv = 0;
    for (const pId of missingAppPlayers) {
      if (rawPlayerIds.has(pId)) missingAppPlayersInCsv++;
      else missingAppPlayersNotInCsv++;
    }
    console.log(`Missing appearance players (${missingAppPlayers.size}): in players.csv = ${missingAppPlayersInCsv}, NOT in players.csv = ${missingAppPlayersNotInCsv}`);

    // Check other tables
    console.log("\n--- 📊 Summary of Other Tables ---");
    const dbTransfersCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM transfers`)).rows[0].count,
      10
    );
    let rawTransferCount = await iterateCsvGz(join(dataDir, "transfers.csv.gz"), () => {});
    console.log(`Transfers: CSV = ${rawTransferCount}, DB = ${dbTransfersCount}, Diff = ${rawTransferCount - dbTransfersCount}`);

    const dbValuationsCount = parseInt(
      (await client.query(`SELECT COUNT(*) as count FROM player_valuations`)).rows[0].count,
      10
    );
    let rawValuationsCount = await iterateCsvGz(join(dataDir, "player_valuations.csv.gz"), () => {});
    console.log(`Player Valuations: CSV = ${rawValuationsCount}, DB = ${dbValuationsCount}, Diff = ${rawValuationsCount - dbValuationsCount}`);

  } finally {
    client.release();
    await pool.end();
  }
}

analyze().catch((e) => {
  console.error("Analysis failed:", e);
  process.exit(1);
});
