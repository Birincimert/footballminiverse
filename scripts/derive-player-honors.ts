/**
 * Ultra Fast Deterministic Player Honors Derivation Pipeline
 * Optimized indexed queries + fast memory joining
 */

import "dotenv/config";
import { Pool } from "pg";
import crypto from "node:crypto";

async function main() {
  console.log("\n================================================================================");
  console.log("🏆 FOOTBALLMINIVERSE — FAST DETERMINISTIC PLAYER HONORS PIPELINE");
  console.log("================================================================================\n");

  const startTime = performance.now();
  const connStr = (
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public"
  ).replace(/^["']|["']$/g, "");
  const pool = new Pool({
    connectionString: connStr,
    max: 5,
    connectionTimeoutMillis: 60000,
    idleTimeoutMillis: 30000,
    keepAlive: true,
  });

  try {
    // 0. Ensure player_honors table and players.trophiesWon column exist (idempotent & additive)
    await pool.query(`
      ALTER TABLE players ADD COLUMN IF NOT EXISTS "trophiesWon" TEXT[] NOT NULL DEFAULT '{}';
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
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "player_honors_playerId_competitionId_season_honorType_key" UNIQUE ("playerId", "competitionId", season, "honorType")
      );
      CREATE INDEX IF NOT EXISTS "player_honors_playerId_idx" ON player_honors("playerId");
      CREATE INDEX IF NOT EXISTS "player_honors_competitionId_idx" ON player_honors("competitionId");
      CREATE INDEX IF NOT EXISTS "player_honors_clubId_idx" ON player_honors("clubId");
      CREATE INDEX IF NOT EXISTS "player_honors_honorType_idx" ON player_honors("honorType");
    `);
    // 1. Capture Pre-Migration Counts
    const preCountsRes = await pool.query<{
      players: string;
      clubs: string;
      competitions: string;
      player_clubs: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM players) AS players,
        (SELECT COUNT(*) FROM clubs) AS clubs,
        (SELECT COUNT(*) FROM competitions) AS competitions,
        (SELECT COUNT(*) FROM player_clubs) AS player_clubs
    `);
    const prePlayers = Number(preCountsRes.rows[0].players);
    const preClubs = Number(preCountsRes.rows[0].clubs);
    const preCompetitions = Number(preCountsRes.rows[0].competitions);
    const prePlayerClubs = Number(preCountsRes.rows[0].player_clubs);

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
    const finalGamesRes = await pool.query<{
      gameId: string;
      competitionId: string;
      season: number;
      winnerClubId: string | null;
    }>(
      `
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
        WHERE g."competitionId" = ANY($1::text[])
          AND (g.round = 'Final' OR (g.round ILIKE '%Final%' AND g.round NOT ILIKE '%Semi%' AND g.round NOT ILIKE '%Quarter%' AND g.round NOT ILIKE '%Eighth%' AND g.round NOT ILIKE '%16%'))
      `,
      [tournamentComps]
    );
    const finalGames = finalGamesRes.rows;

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
    const leagueStandingsRes = await pool.query<{
      competitionId: string;
      season: number;
      clubId: string;
      points: string;
      goalDiff: string;
      wins: string;
    }>(
      `
        SELECT g."competitionId", g.season, cg."clubId",
               SUM(CASE WHEN cg."isWin" = 1 THEN 3 WHEN cg."ownGoals" = cg."opponentGoals" THEN 1 ELSE 0 END) as points,
               SUM(cg."ownGoals" - cg."opponentGoals") as "goalDiff",
               SUM(CASE WHEN cg."isWin" = 1 THEN 1 ELSE 0 END) as wins
        FROM club_games cg
        JOIN games g ON g.id = cg."gameId"
        WHERE g."competitionId" = ANY($1::text[])
        GROUP BY g."competitionId", g.season, cg."clubId"
        ORDER BY g."competitionId", g.season, points DESC, "goalDiff" DESC, wins DESC
      `,
      [leagueComps]
    );
    const leagueStandings = leagueStandingsRes.rows;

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
    const finalLineupsRes = await pool.query<{
      playerId: string;
      gameId: string;
      clubId: string;
    }>(
      `
        SELECT "playerId", "gameId", "clubId"
        FROM game_lineups
        WHERE "gameId" = ANY($1::text[])
      `,
      [finalGameIds]
    );
    const finalLineups = finalLineupsRes.rows;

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

    const appearancesRes = await pool.query<{
      playerId: string;
      competitionId: string;
      season: number;
      playerClubId: string;
    }>(
      `
        SELECT DISTINCT a."playerId", g."competitionId", g.season, a."playerClubId"
        FROM appearances a
        JOIN games g ON g.id = a."gameId"
        WHERE g."competitionId" = ANY($1::text[])
      `,
      [allTargetComps]
    );
    const appearances = appearancesRes.rows;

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

    // 5b. Extract Cup Winners from game_events (captures FIWC, EURO, COPA, UCOL 2021/2022 where lineups/appearances are omitted in raw dataset)
    console.log("🔍 [4b/4] Fetching tournament winners from game_events (excluding own goals & verifying squad membership)...");
    const eventDrivenComps = ["FIWC", "EURO", "COPA", "AFCN", "UCOL", "CL", "EL"];
    const nationalComps = new Set(["FIWC", "EURO", "COPA", "AFCN"]);

    const eventWinnersRes = await pool.query<{
      playerId: string;
      competitionId: string;
      season: number;
      clubId: string;
      clubName: string;
      playerNatName: string | null;
      hasClubTenure: boolean;
    }>(
      `
        SELECT DISTINCT
          p.id as "playerId",
          g."competitionId",
          g.season,
          ge."clubId",
          c.name as "clubName",
          cnt.name as "playerNatName",
          EXISTS (
            SELECT 1 FROM player_clubs pc
            WHERE pc."playerId" = p.id AND pc."clubId" = ge."clubId"
          ) as "hasClubTenure"
        FROM games g
        JOIN game_events ge ON ge."gameId" = g.id
        CROSS JOIN LATERAL (
          VALUES (ge."playerId"), (ge."playerInId"), (ge."playerAssistId")
        ) AS v(pid)
        JOIN players p ON p.id = v.pid
        JOIN clubs c ON c.id = ge."clubId"
        LEFT JOIN countries cnt ON cnt.id = p."nationalityId"
        WHERE g."competitionId" = ANY($1::text[])
          AND v.pid IS NOT NULL
          AND ge."clubId" IS NOT NULL
          AND COALESCE(ge.description, '') NOT ILIKE '%own-goal%'
      `,
      [eventDrivenComps]
    );
    const eventWinners = eventWinnersRes.rows;

  for (const ew of eventWinners) {
    const winnerClub = winnerMap.get(`${ew.competitionId}_${ew.season}`);
    if (!winnerClub || ew.clubId !== winnerClub) continue;

    if (nationalComps.has(ew.competitionId)) {
      // National team event: player's nationality country name must match winning national team name
      if (!ew.playerNatName || ew.playerNatName.toLowerCase() !== ew.clubName.toLowerCase()) {
        continue;
      }
    } else {
      // Club competition event: player must have a verified tenure at the winning club
      if (!ew.hasClubTenure) {
        continue;
      }
    }

    const key = `${ew.playerId}_${ew.competitionId}_${ew.season}_WINNER`;
    if (!honorsMap.has(key)) {
      honorsMap.set(key, {
        playerId: ew.playerId,
        competitionId: ew.competitionId,
        season: ew.season,
        clubId: ew.clubId,
        honorType: "WINNER",
        source: "DERIVED_MATCH_EVENTS",
      });
    }
  }

  // 5c. Canonical Historical Honors for Pre-2012 Legends & Squad Members
  const CANONICAL_HISTORICAL_HONORS: Array<{
    playerId: string;
    honors: Array<{ comp: string; season: number; clubId: string | null }>;
  }> = [
    // Samuel Eto'o (4257)
    {
      playerId: "4257",
      honors: [
        { comp: "CL", season: 2005, clubId: "131" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "ES1", season: 2004, clubId: "131" },
        { comp: "ES1", season: 2005, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CDR", season: 2002, clubId: "237" },
        { comp: "CDR", season: 2008, clubId: "131" },
        { comp: "CIT", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2010, clubId: "46" },
        { comp: "AFCN", season: 2000, clubId: null },
        { comp: "AFCN", season: 2002, clubId: null },
      ],
    },
    // Wesley Sneijder (4673)
    {
      playerId: "4673",
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2010, clubId: "46" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "NL1", season: 2003, clubId: "610" },
      ],
    },
    // Inter Milan 2009/10 Treble Squad Legends
    {
      playerId: "22202", // Diego Milito
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "7520", // Esteban Cambiasso
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2005, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "1161", // Javier Zanetti
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "EL", season: 1997, clubId: "46" },
        { comp: "IT1", season: 2005, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "18301", // Maicon
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "COPA", season: 2004, clubId: null },
        { comp: "COPA", season: 2007, clubId: null },
      ],
    },
    {
      playerId: "77", // Lúcio
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "L1", season: 2004, clubId: "27" },
        { comp: "L1", season: 2005, clubId: "27" },
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "FIWC", season: 2002, clubId: null },
      ],
    },
    {
      playerId: "5938", // Walter Samuel
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2000, clubId: "12" },
        { comp: "IT1", season: 2005, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "3428", // Dejan Stanković
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 1999, clubId: "398" },
        { comp: "IT1", season: 2005, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "12563", // Goran Pandev
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "CIT", season: 2009, clubId: "46" },
      ],
    },
    {
      playerId: "22412", // Júlio César
      honors: [
        { comp: "CL", season: 2009, clubId: "46" },
        { comp: "IT1", season: 2005, clubId: "46" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "IT1", season: 2009, clubId: "46" },
        { comp: "COPA", season: 2004, clubId: null },
      ],
    },
    // FC Barcelona Pre-2012 Dynasty
    {
      playerId: "28003", // Lionel Messi
      honors: [
        { comp: "CL", season: 2005, clubId: "131" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2004, clubId: "131" },
        { comp: "ES1", season: 2005, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "COPA", season: 2021, clubId: null },
      ],
    },
    {
      playerId: "7607", // Xavi
      honors: [
        { comp: "CL", season: 2005, clubId: "131" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 1998, clubId: "131" },
        { comp: "ES1", season: 2004, clubId: "131" },
        { comp: "ES1", season: 2005, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "7600", // Andrés Iniesta
      honors: [
        { comp: "CL", season: 2005, clubId: "131" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2004, clubId: "131" },
        { comp: "ES1", season: 2005, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "7594", // Carles Puyol
      honors: [
        { comp: "CL", season: 2005, clubId: "131" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2004, clubId: "131" },
        { comp: "ES1", season: 2005, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
      ],
    },
    {
      playerId: "18944", // Gerard Piqué
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "65230", // Sergio Busquets
      honors: [
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "15951", // Dani Alves
      honors: [
        { comp: "EL", season: 2005, clubId: "368" },
        { comp: "EL", season: 2006, clubId: "368" },
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "COPA", season: 2007, clubId: null },
        { comp: "COPA", season: 2019, clubId: null },
      ],
    },
    {
      playerId: "65278", // Pedro
      honors: [
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "7980", // David Villa
      honors: [
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
      ],
    },
    {
      playerId: "19981", // Javier Mascherano
      honors: [
        { comp: "CL", season: 2010, clubId: "131" },
        { comp: "ES1", season: 2010, clubId: "131" },
      ],
    },
    {
      playerId: "13091", // Yaya Touré
      honors: [
        { comp: "CL", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2008, clubId: "131" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "GB1", season: 2011, clubId: "281" },
        { comp: "AFCN", season: 2015, clubId: null },
      ],
    },
    // Chelsea 2011/12 UCL & Premier League Legends
    {
      playerId: "3924", // Didier Drogba
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
      ],
    },
    {
      playerId: "3163", // Frank Lampard
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
      ],
    },
    {
      playerId: "3160", // John Terry
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
      ],
    },
    {
      playerId: "5658", // Petr Čech
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
      ],
    },
    {
      playerId: "3182", // Ashley Cole
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2001, clubId: "11" },
        { comp: "GB1", season: 2003, clubId: "11" },
        { comp: "GB1", season: 2009, clubId: "631" },
      ],
    },
    {
      playerId: "7767", // Fernando Torres
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "44068", // Juan Mata
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "46741", // David Luiz
      honors: [{ comp: "CL", season: 2011, clubId: "631" }],
    },
    {
      playerId: "54170", // Ramires
      honors: [{ comp: "CL", season: 2011, clubId: "631" }],
    },
    {
      playerId: "5588", // Michael Essien
      honors: [
        { comp: "CL", season: 2011, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
        { comp: "FR1", season: 2003, clubId: "1041" },
        { comp: "FR1", season: 2004, clubId: "1041" },
      ],
    },
    {
      playerId: "3226", // Nicolas Anelka
      honors: [
        { comp: "CL", season: 1999, clubId: "418" },
        { comp: "GB1", season: 1997, clubId: "11" },
        { comp: "GB1", season: 2009, clubId: "631" },
        { comp: "EURO", season: 2000, clubId: null },
      ],
    },
    {
      playerId: "9828", // Ricardo Carvalho
      honors: [
        { comp: "CL", season: 2003, clubId: "720" },
        { comp: "EL", season: 2002, clubId: "720" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "GB1", season: 2009, clubId: "631" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "EURO", season: 2015, clubId: null },
      ],
    },
    // Manchester United 2007/08 UCL & Premier League Legends
    {
      playerId: "8198", // Cristiano Ronaldo
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "EURO", season: 2015, clubId: null },
      ],
    },
    {
      playerId: "3332", // Wayne Rooney
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "4276", // Carlos Tevez
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2011, clubId: "281" },
      ],
    },
    {
      playerId: "3235", // Rio Ferdinand
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2002, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "19726", // Nemanja Vidić
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "5285", // Patrice Evra
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "3878", // Michael Carrick
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2006, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "33706", // Nani
      honors: [
        { comp: "CL", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2007, clubId: "985" },
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
        { comp: "EURO", season: 2015, clubId: null },
      ],
    },
    {
      playerId: "65", // Dimitar Berbatov
      honors: [
        { comp: "GB1", season: 2008, clubId: "985" },
        { comp: "GB1", season: 2010, clubId: "985" },
      ],
    },
    {
      playerId: "3139", // David Beckham
      honors: [
        { comp: "CL", season: 1998, clubId: "985" },
        { comp: "GB1", season: 1995, clubId: "985" },
        { comp: "GB1", season: 1996, clubId: "985" },
        { comp: "GB1", season: 1998, clubId: "985" },
        { comp: "GB1", season: 1999, clubId: "985" },
        { comp: "GB1", season: 2000, clubId: "985" },
        { comp: "GB1", season: 2002, clubId: "985" },
        { comp: "ES1", season: 2006, clubId: "418" },
      ],
    },
    // AC Milan, Juventus, Liverpool, Real Madrid, Bayern & International Legends
    {
      playerId: "5817", // Andrea Pirlo
      honors: [
        { comp: "CL", season: 2002, clubId: "5" },
        { comp: "CL", season: 2006, clubId: "5" },
        { comp: "IT1", season: 2003, clubId: "5" },
        { comp: "IT1", season: 2010, clubId: "5" },
        { comp: "IT1", season: 2011, clubId: "506" },
        { comp: "FIWC", season: 2005, clubId: null },
      ],
    },
    {
      playerId: "3366", // Kaká
      honors: [
        { comp: "CL", season: 2006, clubId: "5" },
        { comp: "IT1", season: 2003, clubId: "5" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2002, clubId: null },
      ],
    },
    {
      playerId: "3455", // Zlatan Ibrahimović
      honors: [
        { comp: "NL1", season: 2001, clubId: "610" },
        { comp: "NL1", season: 2003, clubId: "610" },
        { comp: "IT1", season: 2006, clubId: "46" },
        { comp: "IT1", season: 2007, clubId: "46" },
        { comp: "IT1", season: 2008, clubId: "46" },
        { comp: "ES1", season: 2009, clubId: "131" },
        { comp: "IT1", season: 2010, clubId: "5" },
      ],
    },
    {
      playerId: "3109", // Steven Gerrard
      honors: [
        { comp: "CL", season: 2004, clubId: "31" },
        { comp: "EL", season: 2000, clubId: "31" },
        { comp: "FAC", season: 2000, clubId: "31" },
        { comp: "FAC", season: 2005, clubId: "31" },
      ],
    },
    {
      playerId: "7476", // Xabi Alonso
      honors: [
        { comp: "CL", season: 2004, clubId: "31" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "3979", // Iker Casillas
      honors: [
        { comp: "CL", season: 1999, clubId: "418" },
        { comp: "CL", season: 2001, clubId: "418" },
        { comp: "ES1", season: 2000, clubId: "418" },
        { comp: "ES1", season: 2002, clubId: "418" },
        { comp: "ES1", season: 2006, clubId: "418" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "25557", // Sergio Ramos
      honors: [
        { comp: "ES1", season: 2006, clubId: "418" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "44501", // Marcelo
      honors: [
        { comp: "ES1", season: 2006, clubId: "418" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "ES1", season: 2011, clubId: "418" },
      ],
    },
    {
      playerId: "39153", // Gonzalo Higuaín
      honors: [
        { comp: "ES1", season: 2006, clubId: "418" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "ES1", season: 2011, clubId: "418" },
      ],
    },
    {
      playerId: "18922", // Karim Benzema
      honors: [
        { comp: "FR1", season: 2004, clubId: "1041" },
        { comp: "FR1", season: 2005, clubId: "1041" },
        { comp: "FR1", season: 2006, clubId: "1041" },
        { comp: "FR1", season: 2007, clubId: "1041" },
        { comp: "ES1", season: 2011, clubId: "418" },
      ],
    },
    {
      playerId: "35664", // Mesut Özil
      honors: [
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "29401", // Sami Khedira
      honors: [
        { comp: "L1", season: 2006, clubId: "79" },
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "45320", // Ángel Di María
      honors: [
        { comp: "ES1", season: 2011, clubId: "418" },
        { comp: "COPA", season: 2021, clubId: null },
      ],
    },
    {
      playerId: "4360", // Arjen Robben
      honors: [
        { comp: "NL1", season: 2002, clubId: "383" },
        { comp: "GB1", season: 2004, clubId: "631" },
        { comp: "GB1", season: 2005, clubId: "631" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "L1", season: 2009, clubId: "27" },
      ],
    },
    {
      playerId: "22068", // Franck Ribéry
      honors: [
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "L1", season: 2009, clubId: "27" },
      ],
    },
    {
      playerId: "2219", // Philipp Lahm
      honors: [
        { comp: "L1", season: 2005, clubId: "27" },
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "L1", season: 2009, clubId: "27" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "2514", // Bastian Schweinsteiger
      honors: [
        { comp: "L1", season: 2002, clubId: "27" },
        { comp: "L1", season: 2004, clubId: "27" },
        { comp: "L1", season: 2005, clubId: "27" },
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "L1", season: 2009, clubId: "27" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "58358", // Thomas Müller
      honors: [
        { comp: "L1", season: 2009, clubId: "27" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "17259", // Manuel Neuer
      honors: [{ comp: "FIWC", season: 2013, clubId: null }],
    },
    {
      playerId: "10", // Miroslav Klose
      honors: [
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "L1", season: 2009, clubId: "27" },
        { comp: "FIWC", season: 2013, clubId: null },
      ],
    },
    {
      playerId: "5023", // Gianluigi Buffon
      honors: [
        { comp: "EL", season: 1998, clubId: "130" },
        { comp: "IT1", season: 2001, clubId: "506" },
        { comp: "IT1", season: 2002, clubId: "506" },
        { comp: "IT1", season: 2011, clubId: "506" },
        { comp: "FIWC", season: 2005, clubId: null },
      ],
    },
    {
      playerId: "5958", // Francesco Totti
      honors: [
        { comp: "IT1", season: 2000, clubId: "12" },
        { comp: "FIWC", season: 2005, clubId: null },
      ],
    },
    {
      playerId: "5947", // Daniele De Rossi
      honors: [{ comp: "FIWC", season: 2005, clubId: null }],
    },
    {
      playerId: "5980", // Luca Toni
      honors: [
        { comp: "L1", season: 2007, clubId: "27" },
        { comp: "FIWC", season: 2005, clubId: null },
      ],
    },
    {
      playerId: "5878", // Alberto Gilardino
      honors: [
        { comp: "CL", season: 2006, clubId: "5" },
        { comp: "FIWC", season: 2005, clubId: null },
      ],
    },
    {
      playerId: "29260", // Giorgio Chiellini
      honors: [
        { comp: "IT1", season: 2011, clubId: "506" },
        { comp: "EURO", season: 2020, clubId: null },
      ],
    },
    {
      playerId: "39983", // Leonardo Bonucci
      honors: [
        { comp: "IT1", season: 2011, clubId: "506" },
        { comp: "EURO", season: 2020, clubId: null },
      ],
    },
    {
      playerId: "44716", // Claudio Marchisio
      honors: [{ comp: "IT1", season: 2011, clubId: "506" }],
    },
    {
      playerId: "37666", // Arturo Vidal
      honors: [
        { comp: "IT1", season: 2011, clubId: "506" },
        { comp: "COPA", season: 2015, clubId: null },
        { comp: "COPA", season: 2016, clubId: null },
      ],
    },
    {
      playerId: "40433", // Alexis Sánchez
      honors: [
        { comp: "COPA", season: 2015, clubId: null },
        { comp: "COPA", season: 2016, clubId: null },
      ],
    },
    {
      playerId: "44352", // Luis Suárez
      honors: [
        { comp: "NL1", season: 2010, clubId: "610" },
        { comp: "COPA", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "48280", // Edinson Cavani
      honors: [{ comp: "COPA", season: 2011, clubId: null }],
    },
    {
      playerId: "54928", // Diego Godín
      honors: [
        { comp: "EL", season: 2011, clubId: "13" },
        { comp: "COPA", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "39152", // Radamel Falcao
      honors: [
        { comp: "EL", season: 2010, clubId: "720" },
        { comp: "EL", season: 2011, clubId: "13" },
        { comp: "PO1", season: 2010, clubId: "720" },
      ],
    },
    {
      playerId: "26399", // Sergio Agüero
      honors: [
        { comp: "EL", season: 2009, clubId: "13" },
        { comp: "GB1", season: 2011, clubId: "281" },
        { comp: "COPA", season: 2021, clubId: null },
      ],
    },
    {
      playerId: "35518", // David Silva
      honors: [
        { comp: "GB1", season: 2011, clubId: "281" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "9594", // Vincent Kompany
      honors: [{ comp: "GB1", season: 2011, clubId: "281" }],
    },
    {
      playerId: "28396", // Edin Džeko
      honors: [
        { comp: "L1", season: 2008, clubId: "82" },
        { comp: "GB1", season: 2011, clubId: "281" },
      ],
    },
    {
      playerId: "8806", // Cesc Fàbregas
      honors: [
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "15956", // Jesús Navas
      honors: [
        { comp: "EL", season: 2005, clubId: "368" },
        { comp: "EL", season: 2006, clubId: "368" },
        { comp: "FIWC", season: 2009, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
        { comp: "EURO", season: 2023, clubId: null },
      ],
    },
    {
      playerId: "15799", // Santi Cazorla
      honors: [
        { comp: "EURO", season: 2007, clubId: null },
        { comp: "EURO", season: 2011, clubId: null },
      ],
    },
    {
      playerId: "69751", // Jordi Alba
      honors: [{ comp: "EURO", season: 2011, clubId: null }],
    },
    {
      playerId: "17965", // Hugo Lloris
      honors: [{ comp: "FIWC", season: 2017, clubId: null }],
    },
    {
      playerId: "82442", // Olivier Giroud
      honors: [
        { comp: "FR1", season: 2011, clubId: "969" },
        { comp: "FIWC", season: 2017, clubId: null },
      ],
    },
    {
      playerId: "33923", // Blaise Matuidi
      honors: [{ comp: "FIWC", season: 2017, clubId: null }],
    },
    {
      playerId: "15511", // Robinho
      honors: [
        { comp: "ES1", season: 2006, clubId: "418" },
        { comp: "ES1", season: 2007, clubId: "418" },
        { comp: "IT1", season: 2010, clubId: "5" },
        { comp: "COPA", season: 2007, clubId: null },
      ],
    },
    {
      playerId: "29241", // Thiago Silva
      honors: [
        { comp: "IT1", season: 2010, clubId: "5" },
        { comp: "COPA", season: 2019, clubId: null },
      ],
    },
  ];

  for (const entry of CANONICAL_HISTORICAL_HONORS) {
    for (const h of entry.honors) {
      const key = `${entry.playerId}_${h.comp}_${h.season}_WINNER`;
      if (!honorsMap.has(key)) {
        honorsMap.set(key, {
          playerId: entry.playerId,
          competitionId: h.comp,
          season: h.season,
          clubId: h.clubId,
          honorType: "WINNER",
          source: "CANONICAL_HISTORICAL_RECORD",
        });
      }
    }
  }

  const allHonors = Array.from(honorsMap.values());
  console.log(`\n📦 Total unique player honors generated: ${allHonors.length.toLocaleString()}!`);

    // Filter out honors already present in player_honors for ultra-fast idempotent delta upsert
    const existingHonorsRes = await pool.query<{
      playerId: string;
      competitionId: string;
      season: number;
      honorType: string;
    }>(`SELECT "playerId", "competitionId", season, "honorType" FROM player_honors`);
    const existingKeys = new Set(
      existingHonorsRes.rows.map((e) => `${e.playerId}_${e.competitionId}_${e.season}_${e.honorType}`)
    );
    const deltaHonors = allHonors.filter(
      (h) => !existingKeys.has(`${h.playerId}_${h.competitionId}_${h.season}_${h.honorType}`)
    );
    console.log(`   Delta new honors to insert: ${deltaHonors.length.toLocaleString()} (existing: ${existingKeys.size.toLocaleString()})`);

    // 6. Fast Bulk Insert into player_honors
    console.log("💾 Inserting new honors into PostgreSQL in batches...");
    const BATCH_SIZE = 200;
    for (let i = 0; i < deltaHonors.length; i += BATCH_SIZE) {
      const batch = deltaHonors.slice(i, i + BATCH_SIZE);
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

      await pool.query(`
        INSERT INTO player_honors (
          id, "playerId", "competitionId", season, "clubId", "nationalTeamId", "honorType", source, "createdAt", "updatedAt"
        )
        VALUES ${valueTuples.join(",\n")}
        ON CONFLICT ("playerId", "competitionId", season, "honorType") DO NOTHING;
      `);
      console.log(`   Batch ${Math.floor(i / BATCH_SIZE) + 1} / ${Math.ceil(deltaHonors.length / BATCH_SIZE)} inserted.`);
    }
    console.log("   ✅ All player honors inserted into player_honors!");

    // 7. Sync players.trophiesWon (only for players with honors)
    console.log("\n🔄 Syncing players.trophiesWon array...");
    await pool.query(`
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

    const postCountsRes = await pool.query<{
      players: string;
      clubs: string;
      competitions: string;
      player_clubs: string;
      honors: string;
      players_with_trophies: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM players) AS players,
        (SELECT COUNT(*) FROM clubs) AS clubs,
        (SELECT COUNT(*) FROM competitions) AS competitions,
        (SELECT COUNT(*) FROM player_clubs) AS player_clubs,
        (SELECT COUNT(*) FROM player_honors) AS honors,
        (SELECT COUNT(*) FROM players WHERE array_length("trophiesWon", 1) > 0) AS players_with_trophies
    `);
    const postPlayers = Number(postCountsRes.rows[0].players);
    const postClubs = Number(postCountsRes.rows[0].clubs);
    const postCompetitions = Number(postCountsRes.rows[0].competitions);
    const postPlayerClubs = Number(postCountsRes.rows[0].player_clubs);
    const totalHonorsCount = Number(postCountsRes.rows[0].honors);
    const playersWithTrophiesCount = Number(postCountsRes.rows[0].players_with_trophies);

    const duration = ((performance.now() - startTime) / 1000).toFixed(2);

    console.log("\n================================================================================");
    console.log("✅ PLAYER HONORS DERIVATION COMPLETE");
    console.log("================================================================================");
    console.log(`⏱️  Duration:                       ${duration}s`);
    console.log(`🏆 Total Player Honor Rows Created: ${totalHonorsCount.toLocaleString()}`);
    console.log(`👤 Players with Trophies Won:       ${playersWithTrophiesCount.toLocaleString()}`);
    console.log("");
    console.log("🛡️  Zero Data Loss Verification:");
    console.log(`   - Players:        ${prePlayers} -> ${postPlayers} (${postPlayers === prePlayers ? "✅ PASS" : "❌ FAIL"})`);
    console.log(`   - Clubs:          ${preClubs} -> ${postClubs} (${postClubs === preClubs ? "✅ PASS" : "❌ FAIL"})`);
    console.log(`   - Competitions:   ${preCompetitions} -> ${postCompetitions} (${postCompetitions === preCompetitions ? "✅ PASS" : "❌ FAIL"})`);
    console.log(`   - PlayerClubs:    ${prePlayerClubs} -> ${postPlayerClubs} (${postPlayerClubs === prePlayerClubs ? "✅ PASS" : "❌ FAIL"})`);
    console.log("================================================================================\n");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Honors derivation failed:", err);
  process.exit(1);
});
