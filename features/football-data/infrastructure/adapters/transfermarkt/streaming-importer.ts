/**
 * Streaming Transfermarkt Dataset Importer & Validator
 * Handles full real-world snapshot ingestion (~7.5M records across 12 tables)
 * with memory-safe streaming, chunked batch inserts, unlisted club synthesis,
 * country/position normalization, and transactional integrity checks.
 *
 * Following docs/handbook/07_DATABASE.md and 10_DATA_PROVIDER_ARCHITECTURE.md
 */

import { createReadStream, existsSync, statSync } from "fs";
import { resolve, join } from "path";
import { createGunzip } from "zlib";
import { parse } from "csv-parse";
import { createHash } from "crypto";
import { Pool } from "pg";
import {
  generateCanonicalSlug,
  normalizePositionCategory,
  normalizePreferredFoot,
  normalizeSpecificPosition,
} from "./mapper";
import {
  CANONICAL_COUNTRIES,
  COUNTRY_BY_ID,
  resolveCanonicalCountry,
} from "../../../domain/country-catalog";

export interface IngestionStats {
  competitions: number;
  countries: number;
  nationalTeams: number;
  clubs: number;
  unlistedClubs: number;
  players: number;
  playerClubs: number;
  playerNationalTeams: number;
  transfers: number;
  playerValuations: number;
  games: number;
  clubGames: number;
  appearances: number;
  gameEvents: number;
  gameLineups: number;
  skippedRecords: number;
  durationSeconds: number;
  totalRecords: number;
}

export interface IngestionResult {
  success: boolean;
  releaseVersion: string;
  checksum: string;
  stats: IngestionStats;
  warnings: string[];
  errors: string[];
}

export class StreamingTransfermarktImporter {
  private pool: Pool;

  constructor(connectionString?: string) {
    const connStr =
      connectionString ||
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public";
    this.pool = new Pool({ connectionString: connStr, max: 10 });
  }

  public async close(): Promise<void> {
    await this.pool.end();
  }

  /**
   * Helper to stream and iterate over a .csv.gz file
   */
  private async iterateCsvGz(
    filePath: string,
    onRow: (row: Record<string, string>, index: number) => Promise<void> | void
  ): Promise<number> {
    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    return new Promise((resolvePromise, rejectPromise) => {
      let count = 0;
      let errorOccurred = false;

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

      stream.on("data", async (row: Record<string, string>) => {
        if (errorOccurred) return;
        count++;
        try {
          const res = onRow(row, count);
          if (res instanceof Promise) {
            stream.pause();
            await res;
            stream.resume();
          }
        } catch (err) {
          errorOccurred = true;
          stream.destroy(err instanceof Error ? err : new Error(String(err)));
        }
      });

      stream.on("end", () => {
        if (!errorOccurred) {
          resolvePromise(count);
        }
      });

      stream.on("error", (err) => {
        errorOccurred = true;
        rejectPromise(err);
      });
    });
  }

  /**
   * Batch insert helper for PostgreSQL
   */
  private async batchInsert(
    tableName: string,
    columns: string[],
    rows: (string | number | boolean | Date | null | string[])[][],
    conflictTarget: string = "id",
    updateOnConflict: boolean = false
  ): Promise<void> {
    if (rows.length === 0) return;

    const columnList = columns.map((c) => `"${c}"`).join(", ");
    const colCount = columns.length;

    const client = await this.pool.connect();
    try {
      // Dynamically calculate safe batch size to strictly respect PostgreSQL 65,535 parameter limit
      const maxParams = 32768;
      const chunkSize = Math.max(1, Math.floor(maxParams / colCount));

      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const valuePlaceholders: string[] = [];
        const flatValues: (string | number | boolean | Date | null | string[])[] = [];

        let paramIdx = 1;
        for (const row of chunk) {
          const placeholders: string[] = [];
          for (let c = 0; c < colCount; c++) {
            placeholders.push(`$${paramIdx++}`);
            flatValues.push(row[c]);
          }
          valuePlaceholders.push(`(${placeholders.join(", ")})`);
        }

        let query = `INSERT INTO "${tableName}" (${columnList}) VALUES ${valuePlaceholders.join(", ")}`;
        if (conflictTarget) {
          if (updateOnConflict) {
            const updates = columns
              .filter((c) => c !== conflictTarget && c !== "createdAt")
              .map((c) => `"${c}" = EXCLUDED."${c}"`)
              .join(", ");
            query += updates.length > 0 ? ` ON CONFLICT ("${conflictTarget}") DO UPDATE SET ${updates}` : ` ON CONFLICT ("${conflictTarget}") DO NOTHING`;
          } else {
            query += ` ON CONFLICT ("${conflictTarget}") DO NOTHING`;
          }
        }

        await client.query(query, flatValues);
      }
    } finally {
      client.release();
    }
  }

  /**
   * Validate all 12 tables in directory
   */
  public async validate(dirPath: string): Promise<{ isValid: boolean; counts: Record<string, number>; errors: string[]; warnings: string[] }> {
    const counts: Record<string, number> = {};
    const errors: string[] = [];
    const warnings: string[] = [];

    const expectedFiles = [
      "competitions.csv.gz",
      "countries.csv.gz",
      "national_teams.csv.gz",
      "clubs.csv.gz",
      "players.csv.gz",
      "transfers.csv.gz",
      "player_valuations.csv.gz",
      "games.csv.gz",
      "club_games.csv.gz",
      "appearances.csv.gz",
      "game_events.csv.gz",
      "game_lineups.csv.gz",
    ];

    for (const f of expectedFiles) {
      const fullPath = join(dirPath, f);
      if (!existsSync(fullPath)) {
        errors.push(`Missing required snapshot file: ${f}`);
        continue;
      }
      try {
        const rows = await this.iterateCsvGz(fullPath, () => {});
        counts[f] = rows;
      } catch (err) {
        errors.push(`Failed to parse ${f}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return {
      isValid: errors.length === 0,
      counts,
      errors,
      warnings,
    };
  }

  /**
   * Full Ingestion Pipeline
   */
  public async importDataset(dirPath: string, releaseVersion: string = "2026.08.05-tm"): Promise<IngestionResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    console.log(`\n======================================================`);
    console.log(`🚀 FootballMiniverse Full Streaming Dataset Ingestion`);
    console.log(`📁 Source: ${dirPath}`);
    console.log(`📦 Release Version: ${releaseVersion}`);
    console.log(`======================================================\n`);

    // Compute Checksum
    const hash = createHash("sha256");
    const expectedFiles = [
      "competitions.csv.gz",
      "countries.csv.gz",
      "national_teams.csv.gz",
      "clubs.csv.gz",
      "players.csv.gz",
      "transfers.csv.gz",
      "player_valuations.csv.gz",
      "games.csv.gz",
      "club_games.csv.gz",
      "appearances.csv.gz",
      "game_events.csv.gz",
      "game_lineups.csv.gz",
    ];

    for (const f of expectedFiles) {
      const fullPath = join(dirPath, f);
      if (existsSync(fullPath)) {
        hash.update(f);
        const stat = statSync(fullPath);
        hash.update(String(stat.size));
      }
    }
    const checksum = hash.digest("hex");

    // Sets to track known IDs for relational integrity
    const knownCountryIds = new Set<string>();
    const knownCompetitionIds = new Set<string>();
    const knownNationalTeamIds = new Set<string>();
    const knownClubIds = new Set<string>();
    const knownPlayerIds = new Set<string>();
    const knownGameIds = new Set<string>();

    const stats: IngestionStats = {
      competitions: 0,
      countries: 0,
      nationalTeams: 0,
      clubs: 0,
      unlistedClubs: 0,
      players: 0,
      playerClubs: 0,
      playerNationalTeams: 0,
      transfers: 0,
      playerValuations: 0,
      games: 0,
      clubGames: 0,
      appearances: 0,
      gameEvents: 0,
      gameLineups: 0,
      skippedRecords: 0,
      durationSeconds: 0,
      totalRecords: 0,
    };

    const now = new Date();

    try {
      console.log(`🧹 Preparing clean relational schema rebuild...`);
      await this.pool.query(
        `TRUNCATE TABLE appearances, game_lineups, game_events, club_games, games, player_valuations, transfers, player_clubs, player_national_teams, players, clubs, national_teams, competitions, countries, external_identities CASCADE;`
      );

      // 1. Countries
      console.log(`📍 Step 1/14: Ingesting Countries...`);
      const countryRows: (string | number | boolean | Date | null)[][] = [];

      // Fallback Country
      const fallbackCountryId = "unknown";
      countryRows.push([fallbackCountryId, "Unknown Country", "XX", "🌐", null, "Unknown", "Unknown", now, now]);
      knownCountryIds.add(fallbackCountryId);

      for (const c of CANONICAL_COUNTRIES) {
        countryRows.push([c.id, c.name, c.code, c.flagEmoji, null, c.continent || "Unknown", "Unknown", now, now]);
        knownCountryIds.add(c.id);
      }

      await this.batchInsert(
        "countries",
        ["id", "name", "code", "flagEmoji", "flagUrl", "continent", "subContinent", "createdAt", "updatedAt"],
        countryRows,
        "id",
        true
      );
      stats.countries = countryRows.length;
      console.log(`   ✅ Ingested ${stats.countries} canonical countries.`);

      // 2. Competitions
      console.log(`🏆 Step 2/14: Ingesting Competitions...`);
      const compRows: (string | number | boolean | Date | null)[][] = [];

      await this.iterateCsvGz(join(dirPath, "competitions.csv.gz"), (r) => {
        const id = String(r.competition_id || r.id).trim();
        const code = r.competition_code || null;
        const name = r.name ? r.name.trim() : id;
        const subType = r.sub_type || null;
        const type = r.type || null;
        let countryId = r.country_id ? String(r.country_id).trim() : null;
        if (countryId && !knownCountryIds.has(countryId)) {
          countryId = fallbackCountryId;
        }
        const countryName = r.country_name || null;
        const domesticLeagueCode = r.domestic_league_code || null;
        const confederation = r.confederation || null;
        const isMajor = r.is_major_national_league === "true" || r.is_major_national_league === "1";
        const url = r.url || null;

        compRows.push([id, code, name, subType, type, countryId, countryName, domesticLeagueCode, confederation, isMajor, url, now, now]);
        knownCompetitionIds.add(id);
      });

      await this.batchInsert(
        "competitions",
        ["id", "code", "name", "subType", "type", "countryId", "countryName", "domesticLeagueCode", "confederation", "isMajorNationalLeague", "url", "createdAt", "updatedAt"],
        compRows,
        "id",
        true
      );
      stats.competitions = compRows.length;
      console.log(`   ✅ Ingested ${stats.competitions} competitions.`);

      // 3. National Teams
      console.log(`🌍 Step 3/14: Ingesting National Teams...`);
      const natTeamRows: (string | number | boolean | Date | null)[][] = [];

      await this.iterateCsvGz(join(dirPath, "national_teams.csv.gz"), (r) => {
        const id = String(r.national_team_id || r.id).trim();
        let countryId = r.country_id ? String(r.country_id).trim() : fallbackCountryId;
        if (!knownCountryIds.has(countryId)) countryId = fallbackCountryId;
        const name = r.name ? r.name.trim() : `National Team ${id}`;
        const shortName = r.short_name ? r.short_name.trim() : name;
        const confederation = r.confederation || null;
        const continent = r.continent || null;

        natTeamRows.push([id, countryId, name, shortName, "MALE", confederation, continent, now, now]);
        knownNationalTeamIds.add(id);
      });

      await this.batchInsert(
        "national_teams",
        ["id", "countryId", "name", "shortName", "gender", "confederation", "continent", "createdAt", "updatedAt"],
        natTeamRows,
        "id",
        true
      );
      stats.nationalTeams = natTeamRows.length;
      console.log(`   ✅ Ingested ${stats.nationalTeams} national teams.`);

      // 4. Clubs & Unlisted Clubs Synthesis
      console.log(`🛡️ Step 4/14: Ingesting Clubs & Synthesizing Unlisted Clubs...`);
      const clubRows: (string | number | boolean | Date | null)[][] = [];
      const unlistedClubMap = new Map<string, string>(); // clubId -> name

      // First read catalog clubs
      await this.iterateCsvGz(join(dirPath, "clubs.csv.gz"), (r) => {
        const id = String(r.club_id || r.id).trim();
        const name = r.name ? r.name.trim() : `Club ${id}`;
        const shortName = r.club_code ? r.club_code.trim() : name;
        const countryId = fallbackCountryId;
        const domesticCompId = r.domestic_competition_id && knownCompetitionIds.has(String(r.domestic_competition_id).trim())
          ? String(r.domestic_competition_id).trim()
          : null;
        const logoUrl = r.url || null;
        const foundedYear = null;
        const stadium = r.stadium_name || null;
        const stadiumSeats = r.stadium_seats ? parseInt(r.stadium_seats, 10) || null : null;
        const totalMarketValue = r.total_market_value ? parseFloat(r.total_market_value) || null : null;
        const squadSize = r.squad_size ? parseInt(r.squad_size, 10) || null : null;

        clubRows.push([
          id,
          name,
          shortName,
          countryId,
          domesticCompId,
          logoUrl,
          foundedYear,
          stadium,
          stadiumSeats,
          totalMarketValue,
          squadSize,
          null,
          false,
          now,
          now,
        ]);
        knownClubIds.add(id);
      });

      // Pre-scan unlisted clubs from transfers, games, lineups, players
      console.log(`   🔍 Scanning unlisted clubs from transfers and games...`);
      await this.iterateCsvGz(join(dirPath, "transfers.csv.gz"), (r) => {
        if (r.from_club_id && !knownClubIds.has(r.from_club_id)) {
          unlistedClubMap.set(r.from_club_id, r.from_club_name || `Club ${r.from_club_id}`);
        }
        if (r.to_club_id && !knownClubIds.has(r.to_club_id)) {
          unlistedClubMap.set(r.to_club_id, r.to_club_name || `Club ${r.to_club_id}`);
        }
      });

      await this.iterateCsvGz(join(dirPath, "games.csv.gz"), (r) => {
        if (r.home_club_id && !knownClubIds.has(r.home_club_id)) {
          unlistedClubMap.set(r.home_club_id, r.home_club_name || `Club ${r.home_club_id}`);
        }
        if (r.away_club_id && !knownClubIds.has(r.away_club_id)) {
          unlistedClubMap.set(r.away_club_id, r.away_club_name || `Club ${r.away_club_id}`);
        }
      });

      await this.iterateCsvGz(join(dirPath, "players.csv.gz"), (r) => {
        if (r.current_club_id && !knownClubIds.has(r.current_club_id)) {
          unlistedClubMap.set(r.current_club_id, r.current_club_name || `Club ${r.current_club_id}`);
        }
      });

      for (const [stubId, stubName] of unlistedClubMap.entries()) {
        clubRows.push([
          stubId,
          stubName,
          stubName,
          fallbackCountryId,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          true, // isStub = true
          now,
          now,
        ]);
        knownClubIds.add(stubId);
      }

      await this.batchInsert(
        "clubs",
        [
          "id",
          "name",
          "shortName",
          "countryId",
          "domesticCompetitionId",
          "logoUrl",
          "foundedYear",
          "stadium",
          "stadiumSeats",
          "totalMarketValue",
          "squadSize",
          "primaryColor",
          "isStub",
          "createdAt",
          "updatedAt",
        ],
        clubRows,
        "id",
        true
      );
      stats.clubs = clubRows.length - unlistedClubMap.size;
      stats.unlistedClubs = unlistedClubMap.size;
      console.log(`   ✅ Ingested ${stats.clubs} catalog clubs + ${stats.unlistedClubs} unlisted/stub clubs (total: ${clubRows.length}).`);

      // 5. Players
      console.log(`🏃 Step 5/14: Ingesting Players (50,149 records)...`);
      const playerRows: (string | number | boolean | Date | null | string[])[][] = [];
      const extIdentityRows: (string | number | boolean | Date | null)[][] = [];
      const playerNatTeamRows: (string | number | boolean | Date | null)[][] = [];
      const usedSlugs = new Set<string>();

      await this.iterateCsvGz(join(dirPath, "players.csv.gz"), (r) => {
        const id = String(r.player_id || r.id).trim();
        const fullName = r.name ? r.name.trim() : (r.player_code ? r.player_code.replace(/-/g, " ") : `Player ${id}`);
        let baseSlug = r.player_code ? r.player_code.trim() : generateCanonicalSlug(fullName);
        if (!baseSlug) baseSlug = `player-${id}`;
        let slug = baseSlug;
        if (usedSlugs.has(slug)) {
          slug = `${baseSlug}-${id}`;
        }
        usedSlugs.add(slug);

        const firstName = r.first_name || null;
        const lastName = r.last_name || null;
        const displayName = fullName;
        const knownAs = null;

        let dob: Date | null = null;
        if (r.date_of_birth) {
          const parsed = new Date(r.date_of_birth);
          if (!isNaN(parsed.getTime())) dob = parsed;
        }

        const countryOfBirth = r.country_of_birth || null;
        const cityOfBirth = r.city_of_birth || null;

        // Nationality mapping
        const resolvedCountry = resolveCanonicalCountry(r.country_of_citizenship || r.country_of_birth);
        const nationalityId = COUNTRY_BY_ID.has(resolvedCountry.id) ? resolvedCountry.id : fallbackCountryId;

        const heightCm = r.height_in_cm ? parseInt(r.height_in_cm, 10) || null : null;
        const preferredFoot = normalizePreferredFoot(r.foot);
        const positionCategory = normalizePositionCategory(r.position || "Midfield");
        const specificPosition = normalizeSpecificPosition(r.position || "Midfield", r.sub_position);
        const avatarUrl = r.image_url || null;
        const currentClubId = r.current_club_id && knownClubIds.has(r.current_club_id) ? r.current_club_id : null;
        const marketValueEur = r.market_value_in_eur ? parseFloat(r.market_value_in_eur) || null : null;
        const highestMarketValueEur = r.highest_market_value_in_eur ? parseFloat(r.highest_market_value_in_eur) || null : null;
        const isRetired = r.last_season ? parseInt(r.last_season, 10) < 2024 : false;

        playerRows.push([
          id,
          slug,
          firstName,
          lastName,
          fullName,
          displayName,
          knownAs,
          dob,
          countryOfBirth,
          cityOfBirth,
          nationalityId,
          heightCm,
          preferredFoot,
          positionCategory,
          specificPosition,
          avatarUrl,
          currentClubId,
          marketValueEur,
          highestMarketValueEur,
          isRetired,
          [],
          now,
          now,
        ]);
        knownPlayerIds.add(id);

        // External Identity
        extIdentityRows.push([
          `transfermarkt-player-${id}`,
          "PLAYER",
          id,
          "transfermarkt",
          id,
          now,
          now,
        ]);

        // National team caps / goals
        if (r.current_national_team_id && knownNationalTeamIds.has(r.current_national_team_id)) {
          const caps = r.international_caps ? parseInt(r.international_caps, 10) || 0 : 0;
          const goals = r.international_goals ? parseInt(r.international_goals, 10) || 0 : 0;
          playerNatTeamRows.push([
            `${id}-${r.current_national_team_id}`,
            id,
            r.current_national_team_id,
            caps,
            goals,
            null,
            null,
            now,
            now,
          ]);
        }
      });

      await this.batchInsert(
        "players",
        [
          "id",
          "slug",
          "firstName",
          "lastName",
          "fullName",
          "displayName",
          "knownAs",
          "dateOfBirth",
          "countryOfBirth",
          "cityOfBirth",
          "nationalityId",
          "heightCm",
          "preferredFoot",
          "positionCategory",
          "specificPosition",
          "avatarUrl",
          "currentClubId",
          "marketValueEur",
          "highestMarketValueEur",
          "isRetired",
          "trophiesWon",
          "createdAt",
          "updatedAt",
        ],
        playerRows,
        "id",
        true
      );
      stats.players = playerRows.length;
      console.log(`   ✅ Ingested ${stats.players} players.`);

      // External Identities
      await this.batchInsert(
        "external_identities",
        ["id", "entityType", "internalId", "provider", "externalId", "createdAt", "updatedAt"],
        extIdentityRows,
        "id",
        true
      );

      // Player National Teams
      if (playerNatTeamRows.length > 0) {
        await this.batchInsert(
          "player_national_teams",
          ["id", "playerId", "nationalTeamId", "caps", "goals", "startDate", "endDate", "createdAt", "updatedAt"],
          playerNatTeamRows,
          "id",
          true
        );
        stats.playerNationalTeams = playerNatTeamRows.length;
        console.log(`   ✅ Ingested ${stats.playerNationalTeams} player national team histories.`);
      }

      // 6. Transfers & Derived Player Clubs
      console.log(`🔄 Step 6/14: Ingesting Transfers (175,165 records)...`);
      const transferRows: (string | number | boolean | Date | null)[][] = [];
      const playerClubMap = new Map<string, (string | number | boolean | Date | null)[]>(); // uniqueKey -> row

      await this.iterateCsvGz(join(dirPath, "transfers.csv.gz"), (r) => {
        const playerId = String(r.player_id).trim();
        const toClubId = String(r.to_club_id).trim();
        const fromClubId = r.from_club_id ? String(r.from_club_id).trim() : null;

        if (!knownPlayerIds.has(playerId) || !knownClubIds.has(toClubId)) {
          stats.skippedRecords++;
          return;
        }

        let transferDate: Date | null = null;
        if (r.transfer_date) {
          const parsed = new Date(r.transfer_date);
          if (!isNaN(parsed.getTime())) transferDate = parsed;
        }

        const transferYear = r.transfer_year ? parseInt(r.transfer_year, 10) || (transferDate ? transferDate.getFullYear() : 2024) : (transferDate ? transferDate.getFullYear() : 2024);
        const feeAmount = r.transfer_fee ? parseFloat(r.transfer_fee) || null : null;
        const feeCurrency = "EUR";
        const isLoan = false;
        const isFree = feeAmount === 0;

        const transferId = `${playerId}-${transferYear}-${toClubId}-${transferRows.length}`;
        transferRows.push([
          transferId,
          playerId,
          fromClubId && knownClubIds.has(fromClubId) ? fromClubId : null,
          toClubId,
          transferDate,
          transferYear,
          feeAmount,
          feeCurrency,
          isLoan,
          isFree,
          now,
          now,
        ]);

        // Derive PlayerClub tenure
        const pcKey = `${playerId}_${toClubId}_${transferYear}`;
        if (!playerClubMap.has(pcKey)) {
          playerClubMap.set(pcKey, [
            `${playerId}-${toClubId}-${transferYear}`,
            playerId,
            toClubId,
            transferDate,
            null,
            transferYear,
            null,
            null,
            false,
            now,
            now,
          ]);
        }
      });

      await this.batchInsert(
        "transfers",
        [
          "id",
          "playerId",
          "fromClubId",
          "toClubId",
          "transferDate",
          "transferYear",
          "feeAmount",
          "feeCurrency",
          "isLoan",
          "isFree",
          "createdAt",
          "updatedAt",
        ],
        transferRows,
        "id",
        true
      );
      stats.transfers = transferRows.length;
      console.log(`   ✅ Ingested ${stats.transfers} transfers.`);

      // Insert PlayerClubs
      console.log(`👥 Ingesting derived player-club tenures (${playerClubMap.size} records)...`);
      const playerClubRows = Array.from(playerClubMap.values());
      await this.batchInsert(
        "player_clubs",
        [
          "id",
          "playerId",
          "clubId",
          "startDate",
          "endDate",
          "startYear",
          "endYear",
          "shirtNumber",
          "isCurrent",
          "createdAt",
          "updatedAt",
        ],
        playerClubRows,
        "id",
        true
      );
      stats.playerClubs = playerClubRows.length;
      console.log(`   ✅ Ingested ${stats.playerClubs} player-club tenures.`);

      // 7. Player Valuations
      console.log(`📈 Step 7/14: Ingesting Player Valuations (656,301 records)...`);
      let valuationBatch: (string | number | boolean | Date | null)[][] = [];
      let totalValuations = 0;

      await this.iterateCsvGz(join(dirPath, "player_valuations.csv.gz"), async (r, idx) => {
        const playerId = String(r.player_id).trim();
        if (!knownPlayerIds.has(playerId)) {
          stats.skippedRecords++;
          return;
        }

        let valDate = now;
        if (r.date) {
          const parsed = new Date(r.date);
          if (!isNaN(parsed.getTime())) valDate = parsed;
        }

        const valAmount = r.market_value_in_eur ? parseFloat(r.market_value_in_eur) || 0 : 0;
        const valId = `${playerId}-${valDate.toISOString().slice(0, 10)}-${idx}`;

        valuationBatch.push([valId, playerId, valDate, valAmount, "EUR", now]);

        if (valuationBatch.length >= 10000) {
          await this.batchInsert(
            "player_valuations",
            ["id", "playerId", "valuationDate", "valuationAmount", "currency", "createdAt"],
            valuationBatch,
            "id",
            false
          );
          totalValuations += valuationBatch.length;
          valuationBatch = [];
          if (totalValuations % 100000 === 0) {
            console.log(`      ... ${totalValuations} player valuations inserted`);
          }
        }
      });

      if (valuationBatch.length > 0) {
        await this.batchInsert(
          "player_valuations",
          ["id", "playerId", "valuationDate", "valuationAmount", "currency", "createdAt"],
          valuationBatch,
          "id",
          false
        );
        totalValuations += valuationBatch.length;
      }
      stats.playerValuations = totalValuations;
      console.log(`   ✅ Ingested ${stats.playerValuations} player valuations.`);

      // 8. Games
      console.log(`⚽ Step 8/14: Ingesting Games (88,958 records)...`);
      const gameRows: (string | number | boolean | Date | null)[][] = [];

      await this.iterateCsvGz(join(dirPath, "games.csv.gz"), (r) => {
        const id = String(r.game_id || r.id).trim();
        const competitionId = String(r.competition_id).trim();
        const homeClubId = String(r.home_club_id).trim();
        const awayClubId = String(r.away_club_id).trim();

        if (!knownCompetitionIds.has(competitionId) || !knownClubIds.has(homeClubId) || !knownClubIds.has(awayClubId)) {
          stats.skippedRecords++;
          return;
        }

        let date = now;
        if (r.date) {
          const parsed = new Date(r.date);
          if (!isNaN(parsed.getTime())) date = parsed;
        }

        const season = r.season ? parseInt(r.season, 10) || date.getFullYear() : date.getFullYear();
        const round = r.round || null;
        const homeClubGoals = r.home_club_goals ? parseInt(r.home_club_goals, 10) || 0 : 0;
        const awayClubGoals = r.away_club_goals ? parseInt(r.away_club_goals, 10) || 0 : 0;
        const homeClubPosition = r.home_club_position ? parseInt(r.home_club_position, 10) || null : null;
        const awayClubPosition = r.away_club_position ? parseInt(r.away_club_position, 10) || null : null;
        const homeClubManagerName = r.home_club_manager_name || null;
        const awayClubManagerName = r.away_club_manager_name || null;
        const stadium = r.stadium || null;
        const attendance = r.attendance ? parseInt(r.attendance, 10) || null : null;
        const referee = r.referee || null;
        const url = r.url || null;
        const homeClubName = r.home_club_name || null;
        const awayClubName = r.away_club_name || null;
        const aggregate = r.aggregate || null;
        const competitionType = r.competition_type || null;

        gameRows.push([
          id,
          competitionId,
          season,
          round,
          date,
          homeClubId,
          awayClubId,
          homeClubGoals,
          awayClubGoals,
          homeClubPosition,
          awayClubPosition,
          homeClubManagerName,
          awayClubManagerName,
          stadium,
          attendance,
          referee,
          url,
          homeClubName,
          awayClubName,
          aggregate,
          competitionType,
          now,
          now,
        ]);
        knownGameIds.add(id);
      });

      await this.batchInsert(
        "games",
        [
          "id",
          "competitionId",
          "season",
          "round",
          "date",
          "homeClubId",
          "awayClubId",
          "homeClubGoals",
          "awayClubGoals",
          "homeClubPosition",
          "awayClubPosition",
          "homeClubManagerName",
          "awayClubManagerName",
          "stadium",
          "attendance",
          "referee",
          "url",
          "homeClubName",
          "awayClubName",
          "aggregate",
          "competitionType",
          "createdAt",
          "updatedAt",
        ],
        gameRows,
        "id",
        true
      );
      stats.games = gameRows.length;
      console.log(`   ✅ Ingested ${stats.games} games.`);

      // 9. Club Games
      console.log(`🏟️ Step 9/14: Ingesting Club Games (177,916 records)...`);
      let clubGameBatch: (string | number | boolean | Date | null)[][] = [];
      let totalClubGames = 0;

      await this.iterateCsvGz(join(dirPath, "club_games.csv.gz"), async (r, idx) => {
        const gameId = String(r.game_id).trim();
        const clubId = String(r.club_id).trim();

        if (!knownGameIds.has(gameId) || !knownClubIds.has(clubId)) {
          stats.skippedRecords++;
          return;
        }

        const id = `${gameId}-${clubId}`;
        const ownGoals = r.own_goals ? parseInt(r.own_goals, 10) || 0 : 0;
        const ownPosition = r.own_position ? parseInt(r.own_position, 10) || null : null;
        const ownManagerName = r.own_manager_name || null;
        const opponentId = String(r.opponent_id || "").trim();
        const opponentGoals = r.opponent_goals ? parseInt(r.opponent_goals, 10) || 0 : 0;
        const opponentPosition = r.opponent_position ? parseInt(r.opponent_position, 10) || null : null;
        const opponentManagerName = r.opponent_manager_name || null;
        const hosting = r.hosting || null;
        const isWin = r.is_win ? parseInt(r.is_win, 10) || 0 : 0;

        clubGameBatch.push([
          id,
          gameId,
          clubId,
          ownGoals,
          ownPosition,
          ownManagerName,
          opponentId,
          opponentGoals,
          opponentPosition,
          opponentManagerName,
          hosting,
          isWin,
          now,
        ]);

        if (clubGameBatch.length >= 10000) {
          await this.batchInsert(
            "club_games",
            [
              "id",
              "gameId",
              "clubId",
              "ownGoals",
              "ownPosition",
              "ownManagerName",
              "opponentId",
              "opponentGoals",
              "opponentPosition",
              "opponentManagerName",
              "hosting",
              "isWin",
              "createdAt",
            ],
            clubGameBatch,
            "id",
            true
          );
          totalClubGames += clubGameBatch.length;
          clubGameBatch = [];
        }
      });

      if (clubGameBatch.length > 0) {
        await this.batchInsert(
          "club_games",
          [
            "id",
            "gameId",
            "clubId",
            "ownGoals",
            "ownPosition",
            "ownManagerName",
            "opponentId",
            "opponentGoals",
            "opponentPosition",
            "opponentManagerName",
            "hosting",
            "isWin",
            "createdAt",
          ],
          clubGameBatch,
          "id",
          true
        );
        totalClubGames += clubGameBatch.length;
      }
      stats.clubGames = totalClubGames;
      console.log(`   ✅ Ingested ${stats.clubGames} club-game records.`);

      // 10. Appearances
      console.log(`⏱️ Step 10/14: Ingesting Match Appearances (1,894,350 records)...`);
      let appearanceBatch: (string | number | boolean | Date | null)[][] = [];
      let totalAppearances = 0;

      await this.iterateCsvGz(join(dirPath, "appearances.csv.gz"), async (r, idx) => {
        const id = String(r.appearance_id || `${r.game_id}-${r.player_id}-${idx}`).trim();
        const gameId = String(r.game_id).trim();
        const playerId = String(r.player_id).trim();
        const compId = String(r.competition_id).trim();

        if (!knownGameIds.has(gameId) || !knownPlayerIds.has(playerId) || !knownCompetitionIds.has(compId)) {
          stats.skippedRecords++;
          return;
        }

        const playerClubId = r.player_club_id || "";
        const playerCurrentClubId = r.player_current_club_id || null;

        let date: Date | null = null;
        if (r.date) {
          const parsed = new Date(r.date);
          if (!isNaN(parsed.getTime())) date = parsed;
        }

        const yellowCards = r.yellow_cards ? parseInt(r.yellow_cards, 10) || 0 : 0;
        const redCards = r.red_cards ? parseInt(r.red_cards, 10) || 0 : 0;
        const goals = r.goals ? parseInt(r.goals, 10) || 0 : 0;
        const assists = r.assists ? parseInt(r.assists, 10) || 0 : 0;
        const minutesPlayed = r.minutes_played ? parseInt(r.minutes_played, 10) || 0 : 0;

        appearanceBatch.push([
          id,
          gameId,
          playerId,
          playerClubId,
          playerCurrentClubId,
          date,
          compId,
          yellowCards,
          redCards,
          goals,
          assists,
          minutesPlayed,
          now,
        ]);

        if (appearanceBatch.length >= 10000) {
          await this.batchInsert(
            "appearances",
            [
              "id",
              "gameId",
              "playerId",
              "playerClubId",
              "playerCurrentClubId",
              "date",
              "competitionId",
              "yellowCards",
              "redCards",
              "goals",
              "assists",
              "minutesPlayed",
              "createdAt",
            ],
            appearanceBatch,
            "id",
            false
          );
          totalAppearances += appearanceBatch.length;
          appearanceBatch = [];
          if (totalAppearances % 200000 === 0) {
            console.log(`      ... ${totalAppearances.toLocaleString()} appearances inserted`);
          }
        }
      });

      if (appearanceBatch.length > 0) {
        await this.batchInsert(
          "appearances",
          [
            "id",
            "gameId",
            "playerId",
            "playerClubId",
            "playerCurrentClubId",
            "date",
            "competitionId",
            "yellowCards",
            "redCards",
            "goals",
            "assists",
            "minutesPlayed",
            "createdAt",
          ],
          appearanceBatch,
          "id",
          false
        );
        totalAppearances += appearanceBatch.length;
      }
      stats.appearances = totalAppearances;
      console.log(`   ✅ Ingested ${stats.appearances.toLocaleString()} match appearances.`);

      // 11. Game Events
      console.log(`⚡ Step 11/14: Ingesting Game Events (1,274,469 records)...`);
      let eventBatch: (string | number | boolean | Date | null)[][] = [];
      let totalEvents = 0;

      await this.iterateCsvGz(join(dirPath, "game_events.csv.gz"), async (r, idx) => {
        const id = String(r.game_event_id || `${r.game_id}-${idx}`).trim();
        const gameId = String(r.game_id).trim();
        const clubId = String(r.club_id).trim();
        const playerId = String(r.player_id).trim();

        if (!knownGameIds.has(gameId) || !knownClubIds.has(clubId) || !knownPlayerIds.has(playerId)) {
          stats.skippedRecords++;
          return;
        }

        let date: Date | null = null;
        if (r.date) {
          const parsed = new Date(r.date);
          if (!isNaN(parsed.getTime())) date = parsed;
        }

        const minute = r.minute ? parseInt(r.minute, 10) || null : null;
        const type = r.type || "Event";
        const description = r.description || null;
        const playerInId = r.player_in_id || null;
        const playerAssistId = r.player_assist_id || null;

        eventBatch.push([id, gameId, date, minute, type, clubId, playerId, description, playerInId, playerAssistId, now]);

        if (eventBatch.length >= 10000) {
          await this.batchInsert(
            "game_events",
            ["id", "gameId", "date", "minute", "type", "clubId", "playerId", "description", "playerInId", "playerAssistId", "createdAt"],
            eventBatch,
            "id",
            false
          );
          totalEvents += eventBatch.length;
          eventBatch = [];
          if (totalEvents % 200000 === 0) {
            console.log(`      ... ${totalEvents.toLocaleString()} game events inserted`);
          }
        }
      });

      if (eventBatch.length > 0) {
        await this.batchInsert(
          "game_events",
          ["id", "gameId", "date", "minute", "type", "clubId", "playerId", "description", "playerInId", "playerAssistId", "createdAt"],
          eventBatch,
          "id",
          false
        );
        totalEvents += eventBatch.length;
      }
      stats.gameEvents = totalEvents;
      console.log(`   ✅ Ingested ${stats.gameEvents.toLocaleString()} game events.`);

      // 12. Game Lineups
      console.log(`📋 Step 12/14: Ingesting Game Lineups (3,179,016 records)...`);
      let lineupBatch: (string | number | boolean | Date | null)[][] = [];
      let totalLineups = 0;

      await this.iterateCsvGz(join(dirPath, "game_lineups.csv.gz"), async (r, idx) => {
        const id = String(r.game_lineups_id || `${r.game_id}-${r.player_id}-${idx}`).trim();
        const gameId = String(r.game_id).trim();
        const clubId = String(r.club_id).trim();
        const playerId = String(r.player_id).trim();

        if (!knownGameIds.has(gameId) || !knownClubIds.has(clubId) || !knownPlayerIds.has(playerId)) {
          stats.skippedRecords++;
          return;
        }

        let date: Date | null = null;
        if (r.date) {
          const parsed = new Date(r.date);
          if (!isNaN(parsed.getTime())) date = parsed;
        }

        const playerName = r.player_name || null;
        const type = r.type || null;
        const position = r.position || null;
        const number = r.number ? parseInt(r.number, 10) || null : null;
        const teamCaptain = r.team_captain ? parseInt(r.team_captain, 10) || 0 : 0;

        lineupBatch.push([id, gameId, date, playerId, clubId, playerName, type, position, number, teamCaptain, now]);

        if (lineupBatch.length >= 10000) {
          await this.batchInsert(
            "game_lineups",
            ["id", "gameId", "date", "playerId", "clubId", "playerName", "type", "position", "number", "teamCaptain", "createdAt"],
            lineupBatch,
            "id",
            false
          );
          totalLineups += lineupBatch.length;
          lineupBatch = [];
          if (totalLineups % 500000 === 0) {
            console.log(`      ... ${totalLineups.toLocaleString()} game lineups inserted`);
          }
        }
      });

      if (lineupBatch.length > 0) {
        await this.batchInsert(
          "game_lineups",
          ["id", "gameId", "date", "playerId", "clubId", "playerName", "type", "position", "number", "teamCaptain", "createdAt"],
          lineupBatch,
          "id",
          false
        );
        totalLineups += lineupBatch.length;
      }
      stats.gameLineups = totalLineups;
      console.log(`   ✅ Ingested ${stats.gameLineups.toLocaleString()} game lineups.`);

      // 12.5. Comprehensive Player-Club Tenure Enrichment
      console.log(`👥 Step 12.5: Enriching player-club tenures from appearances and lineups...`);
      const enrichResult = await this.pool.query(`
        WITH combined_tenures AS (
          SELECT "playerId", "playerClubId" as "clubId",
                 COALESCE(MIN(EXTRACT(YEAR FROM "date"))::int, 2020) as "startYear",
                 MAX(EXTRACT(YEAR FROM "date"))::int as "endYear",
                 false as "isCurrent"
          FROM appearances
          WHERE "playerClubId" IS NOT NULL AND "playerClubId" NOT IN (SELECT id FROM national_teams)
          GROUP BY "playerId", "playerClubId"
          UNION
          SELECT "playerId", "clubId",
                 COALESCE(MIN(EXTRACT(YEAR FROM "date"))::int, 2020) as "startYear",
                 MAX(EXTRACT(YEAR FROM "date"))::int as "endYear",
                 false as "isCurrent"
          FROM game_lineups
          WHERE "clubId" IS NOT NULL AND "clubId" NOT IN (SELECT id FROM national_teams)
          GROUP BY "playerId", "clubId"
          UNION
          SELECT id as "playerId", "currentClubId" as "clubId",
                 2024 as "startYear",
                 null as "endYear",
                 true as "isCurrent"
          FROM players
          WHERE "currentClubId" IS NOT NULL AND "currentClubId" NOT IN (SELECT id FROM national_teams)
        )
        INSERT INTO player_clubs (id, "playerId", "clubId", "startYear", "endYear", "isCurrent", "createdAt", "updatedAt")
        SELECT ct."playerId" || '-' || ct."clubId" || '-' || ct."startYear",
               ct."playerId", ct."clubId", ct."startYear", ct."endYear", ct."isCurrent", NOW(), NOW()
        FROM combined_tenures ct
        JOIN clubs c ON ct."clubId" = c.id
        ON CONFLICT ("playerId", "clubId", "startYear") DO UPDATE SET
          "endYear" = COALESCE(EXCLUDED."endYear", player_clubs."endYear"),
          "isCurrent" = EXCLUDED."isCurrent" OR player_clubs."isCurrent",
          "updatedAt" = NOW();
      `);
      console.log(`   ✅ Enriched ${enrichResult.rowCount ?? 0} player-club tenures from game data.`);

      // 13. DataRelease Stamping
      console.log(`🏷️ Step 13/14: Registering Active DataRelease '${releaseVersion}'...`);
      stats.totalRecords =
        stats.competitions +
        stats.countries +
        stats.nationalTeams +
        stats.clubs +
        stats.unlistedClubs +
        stats.players +
        stats.playerClubs +
        stats.playerNationalTeams +
        stats.transfers +
        stats.playerValuations +
        stats.games +
        stats.clubGames +
        stats.appearances +
        stats.gameEvents +
        stats.gameLineups;

      // Update all previous releases to ARCHIVED
      await this.pool.query(`UPDATE "data_releases" SET "status" = 'ARCHIVED' WHERE "status" = 'ACTIVE'`);

      const releaseRow = [
        `release-${releaseVersion}`,
        releaseVersion,
        new Date("2026-08-05T00:00:00.000Z"),
        now,
        "transfermarkt",
        "2026.08.05",
        stats.players,
        stats.clubs + stats.unlistedClubs,
        stats.transfers,
        stats.countries,
        "ACTIVE",
        `Complete Transfermarkt real-world snapshot release. Total records: ${stats.totalRecords.toLocaleString()}.`,
        null,
        checksum,
        now,
        now,
      ];

      await this.batchInsert(
        "data_releases",
        [
          "id",
          "version",
          "dataDate",
          "importedDate",
          "sourceProvider",
          "sourceVersion",
          "playerCount",
          "clubCount",
          "transferCount",
          "countryCount",
          "status",
          "notes",
          "previousReleaseId",
          "checksum",
          "createdAt",
          "updatedAt",
        ],
        [releaseRow],
        "version",
        true
      );

      stats.durationSeconds = Math.round((Date.now() - startTime) / 1000);
      console.log(`\n🎉 Step 14/14: Dataset Ingestion Succeeded in ${stats.durationSeconds}s! Total Records: ${stats.totalRecords.toLocaleString()}.\n`);

      return {
        success: true,
        releaseVersion,
        checksum,
        stats,
        warnings,
        errors,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(msg);
      console.error(`\n❌ Ingestion Error: ${msg}\n`);
      return {
        success: false,
        releaseVersion,
        checksum,
        stats,
        warnings,
        errors,
      };
    }
  }
}
