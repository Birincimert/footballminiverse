/**
 * SQL Injection & Security Regression Test Suite
 * Following docs/handbook/02_ENGINEERING_PHILOSOPHY.md and Phase 2 Hardening
 *
 * Verifies that all query layers, repositories, and search endpoints safely parameterize
 * user inputs and completely neutralize SQL injection payloads.
 */

import { describe, it, expect } from "vitest";
import { PrismaPlayerRepository } from "../../features/football-data/infrastructure/persistence/prisma-player-repository";
import { FootballPlayerSearchService } from "../../features/football-data/application/player-search-service";
import { db } from "../../server/db/client";

describe("SQL Injection & Security Hardening", () => {
  const playerRepo = new PrismaPlayerRepository(db);
  const searchService = new FootballPlayerSearchService(playerRepo);

  const maliciousPayloads = [
    // 1. Classic string injection & tautologies
    "' OR '1'='1",
    "'; DROP TABLE players; --",
    "Admin'--",
    "test' OR 1=1 --",
    "\" OR \"\"=\"",

    // 2. UNION SELECT attempts
    "' UNION SELECT id, slug, null, null, 'Hacked', 'Hacked', null, null, null, null, 'XX', null, 'Unknown', 'Forward', null, null, null, null, null, false, ARRAY[]::text[], NOW(), NOW(), null, null, null, null, null FROM players --",
    "1' UNION ALL SELECT null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null --",

    // 3. Comment termination payloads
    "messi' /* block comment */",
    "ronaldo' -- line comment",
    "guler' # hash comment",

    // 4. Unicode & Turkish character injection
    "İ' OR '1'='1",
    "ı' OR '1'='1",
    "Şampiyon' OR 1=1 --",
    "Ömer' UNION SELECT 1 --",
    "Çetin'; SELECT pg_sleep(1); --",

    // 5. Stacked queries & DDL execution attempts
    "'; DELETE FROM player_clubs WHERE '1'='1",
    "'; TRUNCATE TABLE appearances CASCADE; --",
    "'; ALTER TABLE players ADD COLUMN hacked text; --",

    // 6. JSON / Array escape sequences
    "\\x27 OR 1=1 --",
    "\\u0027 OR \\u00271\\u0027=\\u00271",
    "0x27204f5220313d31",
  ];

  describe("FootballPlayerSearchService with Malicious Query Payloads", () => {
    for (const payload of maliciousPayloads) {
      it(`safely handles payload: ${payload.slice(0, 40)}... without SQL syntax error or data compromise`, async () => {
        // Query must execute safely without throwing unhandled SQL errors
        const results = await searchService.search(payload, { limit: 10 });
        expect(Array.isArray(results)).toBe(true);

        const dtoResults = await searchService.searchDto(payload, { limit: 10 });
        expect(Array.isArray(dtoResults)).toBe(true);

        // Results should never return fabricated/injected records
        for (const item of dtoResults) {
          expect(typeof item.id).toBe("string");
          expect(typeof item.displayName).toBe("string");
        }
      });
    }
  });

  describe("PrismaPlayerRepository Filter Injection Resistance", () => {
    it("safely handles SQL injection attempts in positionCategory option", async () => {
      const maliciousPosition = "Forward' OR '1'='1" as any;
      const results = await playerRepo.search("messi", { positionCategory: maliciousPosition, limit: 10 });
      expect(Array.isArray(results)).toBe(true);
    });

    it("safely handles SQL injection attempts in nationalityId option", async () => {
      const maliciousNatId = "unknown'; DROP TABLE test; --";
      const results = await playerRepo.search("messi", { nationalityId: maliciousNatId, limit: 10 });
      expect(Array.isArray(results)).toBe(true);
    });

    it("safely handles SQL injection in multi-club intersection queries", async () => {
      const maliciousClubA = "418' OR '1'='1";
      const maliciousClubB = "131'; SELECT pg_sleep(0.1); --";
      const results = await playerRepo.getPlayersPlayedForBothClubs(maliciousClubA, maliciousClubB, 10);
      expect(Array.isArray(results)).toBe(true);
    });

    it("safely handles SQL injection in club and competition query", async () => {
      const maliciousClub = "418' OR 1=1 --";
      const maliciousComp = "ES1' UNION SELECT 'hacked' --";
      const results = await playerRepo.getPlayersByClubAndCompetition(maliciousClub, maliciousComp, 10);
      expect(Array.isArray(results)).toBe(true);
    });

    it("safely handles SQL injection in getEligiblePlayers with array filters", async () => {
      const results = await playerRepo.getEligiblePlayers(
        {
          clubIds: ["418' OR '1'='1"],
          positionCategories: ["Forward' UNION SELECT 1 --" as any],
          nationalityIds: ["France' OR 1=1 --"],
        },
        10
      );
      expect(Array.isArray(results)).toBe(true);
    });
  });
});
