# FOOTBALLMINIVERSE — PRODUCTION HARDENING BASELINE AUDIT
**Date:** August 20, 2026  
**Status:** PHASE 1 COMPLETED (Baseline Established)  
**Author:** Senior Software Architect & Platform Hardening Lead  

---

## 1. Executive Summary & Verification Matrix

An exhaustive discovery of the FootballMiniverse codebase, database, media infrastructure, API layer, and testing suite was performed. The repository serves as the definitive source of truth.

### Baseline Gate Metrics

| Verification Gate | Result | Notes |
| :--- | :--- | :--- |
| **npm test** | ✅ **PASS (165/165 passed)** | 34 test suites across football-data, games, and media |
| **npm run typecheck** | ✅ **PASS (0 errors)** | Full TypeScript strictness |
| **npm run build** | ✅ **PASS (Next.js 16 Turbopack)** | Succeeded with 1 NFT trace warning (importer barrel leakage) |
| **PostgreSQL Database** | ✅ **VERIFIED (7,228,917 rows)** | 17 normalized tables across 1,663 MB PostgreSQL database |
| **Tic-Tac-Toe Reference Game** | ✅ **PASS (100% functional)** | Tested across Easy, Medium, Hard, and Expert tiers |
| **Media Verification** | ✅ **PASS (130 clean assets)** | Verified licenses (CC0/Public Domain/Verified Provenance) |

---

## 2. Actual System Architecture

```
                       PRESENTATION LAYER
     (Next.js 16 App Router / Turbopack / Server & Client Components)
             /                   |                   \
     app/page.tsx     app/games/football-ttt    app/api/* (REST)
                                 |
                                 v
                       APPLICATION LAYER
   (FootballPlayerSearchService, PlayerQueryService, ClubQueryService,
    CareerQueryService, MatchQueryService, TicTacToeService, MediaResolver)
                                 |
                                 v
                         DOMAIN LAYER
   (Entities: Player, Club, Game, Appearance, Transfer, etc.
    Value Objects, Domain Services, Repository & Storage Contracts)
                                 ^
                                 |  [Dependency Inversion]
                     INFRASTRUCTURE LAYER
                 /             |              \
      Prisma 7 / PostgreSQL   R2 / Local FS   Search Normalizers
```

### Physical Directory Map
- `app/` — Next.js 16 App Router pages and 11 REST API endpoints under `app/api/`.
- `features/football-data/` — Core football domain, repository contracts, application query services, Transfermarkt importer, and PostgreSQL/Prisma adapters.
- `features/games/core/` — Platform game engine orchestrators (generation, validation, difficulty, daily challenges, hints).
- `features/games/football-tic-tac-toe/` — Reference 3x3 game domain rules, generators, validators, UI components, and criteria pools.
- `features/media/` — Media pipeline, multi-provider search (Openverse/Wikimedia), license verifiers, Sharp image processor, R2/local storage adapters, and `MediaResolver`.
- `server/db/client.ts` — Prisma client singleton using `@prisma/adapter-pg`.
- `server/services/` — Server service singletons bridging application services with database repositories.
- `scripts/` — 19 CLI developer tools (`data:audit`, `data:coverage`, `media:verify`, etc.).
- `tests/` — 34 Vitest test suites.

---

## 3. Authoritative PostgreSQL Database Inventory

Direct live database inspection reveals the active schema contains **17 canonical models** with **7,228,917 total records**:

| # | Model / Table | Canonical Entity | Actual Row Count | Key Indexes & Constraints |
| :- | :--- | :--- | :---: | :--- |
| 1 | `countries` | 🌐 Countries & Regions | **337** | PK (`id`), Unique (`code`) |
| 2 | `national_teams` | 🌍 National Teams | **124** | PK (`id`), FK (`countryId`) |
| 3 | `competitions` | 🏆 Competitions & Leagues | **65** | PK (`id`), FK (`countryId`), Index (`countryId`) |
| 4 | `clubs` | 🛡️ Football Clubs | **18,719** | PK (`id`), FK (`countryId`, `domesticCompetitionId`) |
| 5 | `players` | 👤 Canonical Footballers | **50,149** | PK (`id`), Unique (`slug`), Pattern B-Tree indexes, MV desc |
| 6 | `player_clubs` | 👥 Club Tenures | **170,111** | PK (`id`), Unique (`playerId`, `clubId`, `startYear`), FKs |
| 7 | `player_national_teams` | 🏅 Int'l Appearances | **3,154** | PK (`id`), Unique (`playerId`, `nationalTeamId`), FKs |
| 8 | `transfers` | 🔄 Transfer Records | **175,165** | PK (`id`), FK (`playerId`, `fromClubId`, `toClubId`) |
| 9 | `player_valuations` | 📈 Historical Valuations | **656,301** | PK (`id`), FK (`playerId`), Index (`playerId`) |
| 10 | `games` | ⚽ Match Fixtures | **87,744** | PK (`id`), FK (`competitionId`, `homeClubId`, `awayClubId`) |
| 11 | `club_games` | 🏟️ Club Match Results | **175,488** | PK (`id`), FK (`gameId`, `clubId`) |
| 12 | `appearances` | ⏱️ Player Match Apps | **1,880,148** | PK (`id`), FK (`gameId`, `playerId`, `competitionId`) |
| 13 | `game_events` | ⚡ Goals/Cards/Subs | **1,130,846** | PK (`id`), FK (`gameId`, `clubId`, `playerId`) |
| 14 | `game_lineups` | 📋 Match Lineups | **2,830,416** | PK (`id`), FK (`gameId`, `playerId`, `clubId`) |
| 15 | `external_identities` | 🔑 Provider Mappings | **50,149** | PK (`id`), Unique (`provider`, `entityType`, `externalId`) |
| 16 | `data_releases` | 📦 Release Metadata | **1** | PK (`id`), Unique (`version`) |
| 17 | `media_assets` | 🖼️ Media Registry | **0** *(130 in manifest)* | PK (`id`), Unique (`entityType`, `entityId`, `assetType`) |

**PostgreSQL Database Size:** 1,663 MB  
**Active Relationship Edges:** 2,228,578  

---

## 4. Confirmed Vulnerabilities & Production Risks

### Risk 1: SQL Injection Vulnerability in Player Repository
- **Location:** `features/football-data/infrastructure/persistence/prisma-player-repository.ts` (lines 239–241, 443, 694, 794)
- **Vulnerability:** Raw SQL strings constructed with interpolated user/query variables and manual `.replace(/'/g, "''")` escaping:
  ```ts
  ${options.positionCategory ? `AND p."positionCategory" = '${options.positionCategory.replace(/'/g, "''")}'` : ""}
  ${options.nationalityId ? `AND p."nationalityId" = '${options.nationalityId.replace(/'/g, "''")}'` : ""}
  ${options.isRetired !== undefined ? `AND p."isRetired" = ${options.isRetired}` : ""}
  ```
  Followed by `db.$queryRawUnsafe(...)`.
- **Mitigation Required:** Migrate all raw SQL queries to parameterized queries using `Prisma.sql` / tagged template literals with strongly typed parameters.

### Risk 2: Silent Database Failure Masking
- **Location:** `PrismaPlayerRepository` (every public method)
- **Vulnerability:** Every database query wraps operations in `try { ... } catch { return this.fallbackRepo... }`. If PostgreSQL experiences a network partition, timeout, or credentials failure, the application silently returns stale in-memory mock data without alerting observability or surfacing structured errors.
- **Mitigation Required:** Separate true entity absence (empty result) from database connection/execution failures. Propagate structured infrastructure errors.

### Risk 3: Heavy In-Memory Fallback Memory Footprint
- **Location:** `features/football-data/infrastructure/persistence/curated-fallback-data.ts` (1.32 MB)
- **Vulnerability:** 1.32 MB of player objects is bundled and eagerly instantiated into RAM in the constructor of `PrismaPlayerRepository` on every server process cold start.
- **Mitigation Required:** Lazy-load or isolate fallback data so it never loads in normal production PostgreSQL execution paths.

### Risk 4: Search Ranking vs. Limit Execution Order Flaw
- **Location:** `PrismaPlayerRepository.search`
- **Vulnerability:** The SQL query limits candidates with `ORDER BY p."marketValueEur" DESC NULLS LAST LIMIT 60` *before* computing relevance ranking in Node.js. If an exact name match or prefix match has a lower market value than 60 other partial substring matches, the exact match is dropped before ranking.
- **Mitigation Required:** Rank candidates in the database query or compute multi-tier relevance ranking before applying the final limit.

### Risk 5: Unbounded / Uncoordinated In-Memory Caches
- **Location:** `PrismaPlayerRepository.searchCache` and `TicTacToeGenerator.globalCandidateCache`
- **Vulnerability:** Uncoordinated process-local `Map` instances without TTL or distributed coordination.
- **Mitigation Required:** Implement a bounded, TTL-aware `CacheService` abstraction supporting in-memory LRU and Redis-compatible backends.

### Risk 6: Lack of Distributed-Capable Rate Limiting
- **Location:** API routes (`/api/players/search`, `/api/clubs/search`, `/api/games/tic-tac-toe/*`)
- **Vulnerability:** Endpoints are completely unthrottled and susceptible to scraping and DoS attacks.
- **Mitigation Required:** Implement a unified rate-limiting middleware/guard with pluggable backends (Memory/Redis) protecting all public API routes.

### Risk 7: Missing API Schema Validation & Internal Error Leakage
- **Location:** `app/api/games/tic-tac-toe/validate`, `generate`, `hint`, `app/api/players/search`
- **Vulnerability:**
  - `validate` and `generate` routes use manual body property lookups (`body.difficulty || "medium"`) without Zod validation or coordinate bounds checking.
  - Route error handlers return `{ success: false, error: err.message }` which can leak database connection strings, table names, or internal stack traces.
- **Mitigation Required:** Enforce Zod schemas across all routes and implement centralized, sanitized API response helpers (`apiSuccess`, `apiError`).

### Risk 8: Feature Barrel Leakage Tracing Entire Workspace
- **Location:** `features/football-data/index.ts`
- **Vulnerability:** Re-exports heavy infrastructure adapters (`StreamingTransfermarktImporter`, `PrismaPlayerRepository`) containing `fs`, `zlib`, `csv-parse`. Importing types from `features/football-data` into API routes causes Next.js Turbopack to trace the entire file system during build.
- **Mitigation Required:** Clean public feature barrel exports to only expose domain entities, contracts, DTOs, and application query services.

### Risk 9: Monolithic Repository Responsibilities
- **Location:** `PrismaPlayerRepository` (966 lines)
- **Vulnerability:** Violates Single Responsibility by handling basic queries, search, multi-club intersection queries, transfers, valuations, and fallback mocking all in one class.
- **Mitigation Required:** Decompose into specialized repositories (`PlayerQueryRepository`, `PlayerSearchRepository`, `PlayerRelationshipRepository`) behind domain interfaces.

### Risk 10: Importer Batch Parameter Limit Overflow
- **Location:** `StreamingTransfermarktImporter.batchInsert`
- **Vulnerability:** Hardcoded `chunkSize = 2000` with up to 23 columns generates 46,000 parameters per insert, exceeding the 32,767 threshold of some PostgreSQL configurations.
- **Mitigation Required:** Implement dynamic chunk sizing based on column count: `Math.floor(30000 / columns.length)`.

---

## 5. False Positives & Documentation Corrections

1. **pg_trgm Extension Status:**  
   *Previous Claim:* pg_trgm extension and GIN trigram indexes are active across player names.  
   *Actual Finding:* Only `plpgsql` is installed in PostgreSQL (`SELECT extname FROM pg_extension`). Player pattern matching currently uses B-Tree indexes with `text_pattern_ops`.
2. **Media Asset Database Count:**  
   *Previous Claim:* "17 tables fully populated, 0 broken media in database".  
   *Actual Finding:* Table `media_assets` has 0 rows in PostgreSQL; media verification is driven by a local JSON manifest registry (`130 verified assets`). Real verified player photography is 24/50,149 (0.05%), with 99.95% utilizing deterministic SVG/athletic avatars.
3. **Prisma Migrations History:**  
   *Previous Claim:* Prisma migrations are complete for all 17 tables.  
   *Actual Finding:* `prisma/migrations/` contains only 1 migration covering 11 tables. Tables for matches, lineups, and events (`competitions`, `games`, `club_games`, `appearances`, `game_events`, `game_lineups`) were created via streaming import DDL.

---

## 6. Proposed Implementation Order

To maintain 100% stability and zero breakage of Tic-Tac-Toe:

```
┌─────────────────────────────────────────────────────────────┐
│ PHASE 2: Critical Security Fixes                            │
│ - Fix SQL injection with Prisma.sql / tagged parameters     │
│ - Remove raw error leakage in API responses                 │
│ - Add SQL injection regression tests                        │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 3: Database Foundation & Safe Audit Tooling           │
│ - Upgrade npm run data:audit & npm run data:integrity       │
│ - Safe parameter limits in batch inserts                    │
│ - Verify / document query performance                       │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 4: Authoritative Search Architecture                  │
│ - Multi-tier DB ranking BEFORE limit                        │
│ - Turkish & Unicode diacritic search normalizer             │
│ - Search regression tests ("messi", "re", "guler", etc.)    │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 5: API Layer Hardening & Rate Limiting                │
│ - Zod validation on all routes                              │
│ - Standardized API error & response envelope                │
│ - Pluggable RateLimiter abstraction                         │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 6: Media Architecture Unification                     │
│ - Consolidate into authoritative MediaResolver              │
│ - Distinguish Real vs. Fallback vs. Broken media            │
│ - Update npm run data:coverage                              │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 7: Repository Responsibility Separation               │
│ - Split PrismaPlayerRepository -> Search / Query / Relation │
│ - Decouple fallback data from production path               │
│ - Clean feature barrel exports                              │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 8: Importer & Caching Hardening                       │
│ - Isolate streaming importer modules                        │
│ - Implement bounded TTL CacheService                        │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ PHASE 9: Full Regression & Production Gate Verification     │
│ - Execute full test suite + Tic-Tac-Toe E2E                 │
│ - Execute typecheck, build, data audits                     │
│ - Generate FINAL_PRODUCTION_HARDENING_REPORT.md             │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Baseline Verification Sign-Off

- **Test Suite:** 34/34 test files passed (165 tests).
- **TypeScript:** Strict typecheck passed (0 errors).
- **Production Build:** Next.js build completed successfully.
- **Reference Game:** Football Tic-Tac-Toe daily/generated challenges fully operational.
- **Data Safety:** Database read-only during discovery phase; zero modifications performed.

*Baseline established. Ready for Phase 2 execution upon user review.*
