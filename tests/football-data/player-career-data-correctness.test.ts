/**
 * Player Career Data Correctness Test Suite
 * Authoritatively validates empirical football data accuracy in PostgreSQL:
 * - Wesley Sneijder career clubs (Ajax, Real Madrid, Inter, Galatasaray, Nice, Al-Gharafa)
 * - Georginio Wijnaldum career clubs (Feyenoord, PSV, Newcastle, Liverpool, PSG, Roma, Al-Ettifaq)
 * - Query deduplication (no duplicate players when multiple tenures exist)
 * - Canonical football nationality matching (no countryOfBirth false positives)
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "../../server/db/client";
import { PrismaPlayerRepository } from "../../features/football-data/infrastructure/persistence/prisma-player-repository";
import { TicTacToeQueryService } from "../../features/football-data/application/tic-tac-toe-query-service";

describe("Authoritative Football Data Correctness", () => {
  let playerRepo: PrismaPlayerRepository;
  let queryService: TicTacToeQueryService;

  beforeAll(() => {
    playerRepo = new PrismaPlayerRepository(db);
    queryService = new TicTacToeQueryService(playerRepo);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  describe("Wesley Sneijder (id: 4673) Career Verification", () => {
    it("should possess all canonical career club tenures in database", async () => {
      const clubHistory = await playerRepo.getClubHistory("4673");
      const clubIds = new Set(clubHistory.map((ch) => ch.clubId));

      // Ajax (610), Real Madrid (418), Inter Milan (46), Galatasaray (141), Nice (417)
      expect(clubIds.has("610")).toBe(true); // Ajax Amsterdam
      expect(clubIds.has("418")).toBe(true); // Real Madrid
      expect(clubIds.has("46")).toBe(true);  // Inter Milan
      expect(clubIds.has("141")).toBe(true); // Galatasaray
      expect(clubIds.has("417")).toBe(true); // OGC Nice
    });

    it("should authoritatively validate Sneijder for Real Madrid x Inter Milan intersection", async () => {
      const validation = await queryService.validatePlayerForCell("4673", {
        clubIdA: "418", // Real Madrid
        clubIdB: "46",  // Inter Milan
        clubLabelA: "Real Madrid",
        clubLabelB: "Inter Milan",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });

    it("should authoritatively validate Sneijder for Inter Milan x Galatasaray intersection", async () => {
      const validation = await queryService.validatePlayerForCell("4673", {
        clubIdA: "46",  // Inter Milan
        clubIdB: "141", // Galatasaray
        clubLabelA: "Inter Milan",
        clubLabelB: "Galatasaray",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });

    it("should authoritatively validate Sneijder for Real Madrid x Netherlands intersection", async () => {
      const validation = await queryService.validatePlayerForCell("4673", {
        clubIdA: "418", // Real Madrid
        nationalityId: "Netherlands",
        clubLabelA: "Real Madrid",
        nationalityLabel: "Netherlands",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });
  });

  describe("Georginio Wijnaldum (id: 49499) PSG & Liverpool Intersections", () => {
    it("should possess PSG (583), Liverpool (31), Newcastle (762), and Roma (12) in database", async () => {
      const clubHistory = await playerRepo.getClubHistory("49499");
      const clubIds = new Set(clubHistory.map((ch) => ch.clubId));

      expect(clubIds.has("583")).toBe(true); // Paris Saint-Germain
      expect(clubIds.has("31")).toBe(true);  // Liverpool FC
      expect(clubIds.has("762")).toBe(true); // Newcastle United
      expect(clubIds.has("12")).toBe(true);  // AS Roma
    });

    it("should validate Wijnaldum for PSG x Liverpool intersection", async () => {
      const validation = await queryService.validatePlayerForCell("49499", {
        clubIdA: "583", // PSG
        clubIdB: "31",  // Liverpool
        clubLabelA: "Paris SG",
        clubLabelB: "Liverpool",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });

    it("should return Wijnaldum in getPlayersPlayedForBothClubs without duplicate player rows", async () => {
      const players = await playerRepo.getPlayersPlayedForBothClubs("583", "31", 20);
      const wijnaldum = players.find((p) => p.id === "49499");

      expect(wijnaldum).toBeDefined();
      expect(wijnaldum?.displayName).toContain("Wijnaldum");

      // Verify no duplicate IDs in result set
      const playerIds = players.map((p) => p.id);
      const uniqueIds = new Set(playerIds);
      expect(playerIds.length).toBe(uniqueIds.size);
    });

    it("should return distinct player list for PSG (583) without duplicates", async () => {
      const players = await playerRepo.getEligiblePlayers({ clubIds: ["583"] }, 30);
      const playerIds = players.map((p) => p.id);
      const uniqueIds = new Set(playerIds);

      expect(playerIds.length).toBe(uniqueIds.size);
      expect(players.length).toBeGreaterThan(0);
    });
  });

  describe("Canonical Nationality Matching (No countryOfBirth false positives)", () => {
    it("should reject player if canonical nationality does not match, even if birthplace matches", async () => {
      // Find a player whose countryOfBirth != nationality.name
      const dualNatRows = await db.$queryRaw<Array<{ id: string; countryOfBirth: string; natName: string }>>`
        SELECT p.id, p."countryOfBirth", c.name as "natName"
        FROM players p
        JOIN countries c ON p."nationalityId" = c.id
        WHERE p."countryOfBirth" IS NOT NULL
          AND LOWER(p."countryOfBirth") != LOWER(c.name)
          AND p."countryOfBirth" != ''
        LIMIT 5;
      `;

      expect(dualNatRows.length).toBeGreaterThan(0);
      const targetPlayer = dualNatRows[0];

      // 1. Validation using birth country (which is NOT canonical nationality) must FAIL
      const invalidBirthNatValidation = await queryService.validatePlayerForCell(targetPlayer.id, {
        nationalityId: targetPlayer.countryOfBirth,
        nationalityLabel: targetPlayer.countryOfBirth,
      });

      expect(invalidBirthNatValidation.isValid).toBe(false);
      expect(invalidBirthNatValidation.code).toBe("PLAYER_NOT_NATIONALITY");

      // 2. Validation using canonical nationality MUST SUCCEED
      const validNatValidation = await queryService.validatePlayerForCell(targetPlayer.id, {
        nationalityId: targetPlayer.natName,
        nationalityLabel: targetPlayer.natName,
      });

      expect(validNatValidation.isValid).toBe(true);
      expect(validNatValidation.code).toBe("MOVE_VALID");
    });
  });

  describe("Samuel Eto'o (id: 4257), Inter Milan (46) & LaLiga (ES1) Verification", () => {
    it("should possess Samuel Eto'o canonical career clubs including Barcelona (131), Inter Milan (46), Real Madrid (418), Mallorca (237), and Chelsea (631)", async () => {
      const clubHistory = await playerRepo.getClubHistory("4257");
      const clubIds = new Set(clubHistory.map((ch) => ch.clubId));

      expect(clubIds.has("131")).toBe(true); // FC Barcelona
      expect(clubIds.has("46")).toBe(true);  // Inter Milan
      expect(clubIds.has("418")).toBe(true); // Real Madrid
      expect(clubIds.has("237")).toBe(true); // RCD Mallorca
      expect(clubIds.has("631")).toBe(true); // Chelsea FC
    });

    it("should validate Samuel Eto'o for Inter Milan (46) x LaLiga (ES1 PLAYED) intersection", async () => {
      const validation = await queryService.validatePlayerForCell("4257", {
        clubIdA: "46",
        clubLabelA: "Inter Milan",
        competitionId: "ES1",
        competitionRequirement: "PLAYED",
        competitionLabel: "LaLiga",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });

    it("should validate Samuel Eto'o for FC Barcelona (131) x Inter Milan (46) intersection", async () => {
      const validation = await queryService.validatePlayerForCell("4257", {
        clubIdA: "131",
        clubIdB: "46",
        clubLabelA: "FC Barcelona",
        clubLabelB: "Inter Milan",
      });

      expect(validation.isValid).toBe(true);
      expect(validation.code).toBe("MOVE_VALID");
    });
  });
});
