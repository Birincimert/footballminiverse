# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Football Data Foundation Architecture (v1)

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Architecture & Operations Guide |
| Owner | Senior Data Architect |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the architectural specification, database design, ETL pipeline, release management, and operational workflows for the **FootballMiniverse Data Foundation v1**.

The platform consumes football datasets without coupling game logic or domain models to any external data provider (such as Transfermarkt, Kaggle, Opta, or custom CSV/JSON scrapers).

---

# 2. Conceptual Architecture

The data lifecycle follows a strict unidirectional pipeline:

```text
External Dataset (e.g. Transfermarkt / Kaggle / APIs)
        ↓
Raw Immutable Snapshot (data/raw/{version}/)
        ↓
Dataset Validator (Zod + Relational Integrity Rules)
        ↓
Normalizer & Mapper (Canonical FootballMiniverse Domain)
        ↓
PostgreSQL Database (Prisma ORM / Transactional Staging)
        ↓
Data Release Promotion (DataRelease versioning & checksums)
        ↓
Provider-Independent Repository Interfaces (IPlayerRepository, IClubRepository, etc.)
        ↓
Application Services & Games (Tic-Tac-Toe, Guess The Player, Career Path, etc.)
```

### Core Invariant
> **The game domain must NEVER directly reference external provider IDs, raw CSV schemas, or vendor response structures.**

---

# 3. Canonical Domain Entities

Located in `features/football-data/domain/entities.ts`:

- **`Country`**: Canonical geographical entity (`id`, `name`, `code`, `flagEmoji`, `flagUrl`).
- **`NationalTeam`**: International football squad (`id`, `countryId`, `name`, `shortName`, `gender`).
- **`Club`**: Professional football club (`id`, `name`, `shortName`, `countryId`, `foundedYear`, `stadium`, `primaryColor`).
- **`Player`**: Canonical player representation (`id`, `slug`, `fullName`, `displayName`, `knownAs`, `nationalityId`, `positionCategory`, `specificPosition`, `preferredFoot`, `isRetired`, `trophiesWon`).
- **`PlayerClubHistory`**: Historical and current club tenures (`id`, `playerId`, `clubId`, `startYear`, `endYear`, `shirtNumber`, `isCurrent`).
- **`Transfer`**: Historical transfer event (`id`, `playerId`, `fromClubId`, `toClubId`, `transferYear`, `fee`, `isLoan`, `isFree`).
- **`PlayerValuation`**: Time-series market valuation record.
- **`DataRelease`**: First-class release record tracking data date, imported date, provider, entity counts, notes, and SHA-256 checksums.
- **`MediaAsset`**: Media assets with license metadata (`EDITORIAL`, `CREATIVE_COMMONS`, `PUBLIC_DOMAIN`, `INTERNAL_ASSET`) and production approval status.
- **`ExternalIdentity`**: Decoupled provider-to-internal identity mapping (`provider`, `entityType`, `externalId`, `internalId`).

---

# 4. Relational Database Schema (`prisma/schema.prisma`)

Persisted in PostgreSQL (17 Canonical Tables | 7,228,917 Rows | 1,663 MB Disk Footprint):

| Table | Primary Key | Key Relations & Constraints | Indexed Lookups | Disk Allocation |
|---|---|---|---|---|
| `game_lineups` | `id` (text) | FK `gameId`, FK `clubId`, FK `playerId` | `gameId`, `playerId`, `clubId` | 707 MB (2,830,416 rows) |
| `appearances` | `id` (text) | FK `gameId`, FK `playerId`, FK `playerClubId` | `gameId`, `playerId`, `playerClubId` | 350 MB (1,880,148 rows) |
| `game_events` | `id` (text) | FK `gameId`, FK `clubId`, FK `playerId` | `gameId`, `clubId`, `playerId` | 285 MB (1,130,846 rows) |
| `player_valuations` | `id` (UUID) | FK `playerId` -> `players.id` | `playerId`, `date` | 103 MB (656,301 rows) |
| `players` | `id` (text) | `slug` UNIQUE, FK `nationalityId` -> `countries.id` | `slug`, `nationalityId`, `positionCategory`, `displayName`, `fullName` | 55 MB (50,149 rows) |
| `player_clubs` | `id` (UUID) | FK `playerId`, FK `clubId`, UNIQUE(`playerId`, `clubId`, `startYear`) | `playerId`, `clubId`, `startYear` | 36 MB (170,111 rows) |
| `transfers` | `id` (UUID) | FK `playerId`, FK `fromClubId` (nullable), FK `toClubId` | `playerId`, `fromClubId`, `toClubId` | 36 MB (175,165 rows) |
| `games` | `id` (text) | FK `competitionId`, FK `homeClubId`, FK `awayClubId` | `competitionId`, `season`, `date` | 33 MB (87,744 rows) |
| `club_games` | `id` (text) | FK `gameId`, FK `clubId`, FK `opponentId` | `gameId`, `clubId`, `opponentId` | 32 MB (175,488 rows) |
| `external_identities` | `id` (UUID) | UNIQUE(`provider`, `entityType`, `externalId`) | `internalId` | 15 MB (50,149 rows) |
| `clubs` | `id` (text) | FK `countryId` -> `countries.id`, FK `domesticCompetitionId` | `countryId`, `domesticCompetitionId` | 2.8 MB (18,719 rows) |
| `player_national_teams` | `id` (UUID) | FK `playerId`, FK `nationalTeamId`, UNIQUE(`playerId`, `nationalTeamId`) | `playerId`, `nationalTeamId` | 832 kB (3,154 rows) |
| `countries` | `id` (text) | `code` UNIQUE | `code` | 152 kB (337 rows) |
| `competitions` | `id` (text) | FK `countryId` (nullable) -> `countries.id` | `countryId`, `type` | 80 kB (65 rows) |
| `national_teams` | `id` (text) | FK `countryId` -> `countries.id` | `countryId` | 64 kB (124 rows) |
| `data_releases` | `id` (UUID) | `version` UNIQUE | `version` | 48 kB (1 active snapshot) |
| `media_assets` | `id` (UUID) | UNIQUE(`entityType`, `entityId`, `assetType`) | `entityId` | 32 kB (verified registry) |

---

# 5. Data Release Lifecycle & Public Representation

Every dataset import is stamped with a `DataRelease` record:

```json
{
  "version": "2026.08.15",
  "dataDate": "2026-08-15T00:00:00.000Z",
  "importedDate": "2026-08-15T18:30:00.000Z",
  "sourceProvider": "transfermarkt",
  "sourceVersion": "2026-summer-v1",
  "playerCount": 1150,
  "clubCount": 120,
  "transferCount": 3400,
  "countryCount": 85,
  "status": "ACTIVE",
  "checksum": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "notes": "Summer 2026 Transfer Dataset Update"
}
```

### Public Representation
FootballMiniverse displays this to players on game dashboards and footer badges:
> **"Data updated: August 15, 2026 (Release 2026.08.15)"**

This guarantees historical traceability and prevents confusion about player transfers or current club affiliations.

---

# 6. Raw Snapshot Storage & .gitignore Strategy

- `data/raw/{release-tag}/`: Immutable raw provider files (CSV/JSON). Ignored by Git.
- `data/processed/{release-tag}/`: Normalized intermediate datasets. Ignored by Git.
- `data/manifests/`: Lightweight release metadata manifests (`2026.08.15.json`). Tracked in Git.
- `data/fixtures/`: Curated mock datasets for automated tests and offline development. Tracked in Git.

---

# 7. Import & Validation Pipeline

The ETL pipeline (`TransfermarktDatasetImporter`) runs in 5 deterministic steps:

1. **Schema Validation**: Evaluates raw payload against strict Zod schemas (`RawPlayerSchema`, `RawClubSchema`, etc.).
2. **Relational Integrity Validation**:
   - Rejects duplicate player IDs or club IDs.
   - Detects orphan foreign keys (players with non-existent country IDs, transfers referencing non-existent clubs).
   - Validates career timeline consistency (`endYear >= startYear`).
3. **Normalization**:
   - Maps raw provider position strings (`"Torwart"`, `"Centre-Forward"`, `"Linksaußen"`) into canonical `PositionCategory` (`Goalkeeper`, `Defender`, `Midfielder`, `Forward`).
   - Normalizes names, diacritics, and generates URL-safe slugs.
   - Standardizes currencies and transfer fee amounts.
4. **Transactional Staging**:
   - Executes atomic PostgreSQL upserts inside a database transaction (`$transaction`). If any entity fails, all changes roll back safely.
5. **Release Stamping**:
   - Computes SHA-256 dataset hash and activates the `DataRelease`.

---

# 8. Provider-Independent Repositories & Search Engine

Application use cases interact with repositories via clean contracts:
- `IPlayerRepository`:
  - `getById(id: string)`
  - `getBySlug(slug: string)`
  - `search(query: string, options?: PlayerSearchOptions)`
  - `getEligiblePlayers(filter: PlayerEligibilityFilter, limit?: number)`
  - `getClubHistory(playerId: string)`
  - `getTransfers(playerId: string)`
  - `getNationalTeamHistory(playerId: string)`
  - `getRandomPlayers(criteria?: RandomPlayerCriteria)`
  - `getPlayersPlayedForBothClubs(clubIdA: string, clubIdB: string, limit?: number)`
  - `getPlayersByClub(clubId: string, limit?: number, offset?: number)`
  - `getPlayersByNationality(nationalityId: string, limit?: number, offset?: number)`
  - `getPlayersByCompetition(competitionId: string, limit?: number, offset?: number)`
- `IClubRepository`:
  - `getById(id: string)`
  - `search(query: string, limit?: number)`
  - `getByCountry(countryId: string, limit?: number)`
  - `getByCompetition(competitionId: string)`
  - `getRandomClubs(count?: number, countryId?: string)`
- `ICompetitionRepository`:
  - `getById(id: string)`
  - `search(query: string, limit?: number)`
  - `getByCountry(countryId: string)`
  - `getMajorNationalLeagues()`
- `INationalTeamRepository`:
  - `getById(id: string)`
  - `getByCountry(countryId: string)`
  - `getPlayers(nationalTeamId: string, limit?: number)`
- `ICountryRepository`:
  - `getById(id: string)`
  - `getByCode(code: string)`
  - `search(query: string, limit?: number)`
- `ITransferRepository`:
  - `getByPlayer(playerId: string)`
  - `getByClub(clubId: string, limit?: number)`
  - `getRecent(limit?: number)`
- `IPlayerValuationRepository`:
  - `getByPlayer(playerId: string)`
  - `getLatestByPlayer(playerId: string)`
  - `getHighestByPlayer(playerId: string)`
  - `getValuationNearDate(playerId: string, targetDate: Date)`
- `IMatchRepository`:
  - `getGameById(gameId: string)`
  - `getGamesByClub(clubId: string, limit?: number, offset?: number)`
  - `getGamesByCompetition(competitionId: string, season?: number, limit?: number, offset?: number)`
  - `getGamesByPlayer(playerId: string, limit?: number, offset?: number)`
  - `getRecentGames(limit?: number)`
  - `getLineupsByGame(gameId: string)`
  - `getEventsByGame(gameId: string)`
  - `getAppearancesByGame(gameId: string)`
  - `getAppearancesByPlayer(playerId: string, limit?: number, offset?: number)`
  - `getRandomGame(competitionId?: string)`
- `IDataReleaseRepository`:
  - `getLatestActive()`
  - `getByVersion(version: string)`

### Search Engine Capabilities
- **Diacritic-Insensitive**: Matches `Mbappé` when searching `mbappe`, `Mesut Özil` when searching `ozil`, `Arda Güler` when searching `guler`.
- **Ranked Multi-Strategy Scoring**:
  - **Rank 1**: Exact full name match
  - **Rank 2**: Full display name starts with query
  - **Rank 3**: Individual word token / surname starts with query (e.g. searching `"var"` matches `Raphaël Varane`)
  - **Rank 4**: Substring containment

---

# 9. Pure Domain Engines

### Career Resolver (`CareerResolver`)
- Synthesizes `playerClubs`, `transfers`, and `appearances` into a clean chronological `PlayerCareer` timeline.
- Handles loan detections, free transfers, retirement state, and merges duplicate contiguous tenures.
- Deterministic: same inputs produce strictly identical timeline outputs.

### Market Value Engine (`MarketValueEngine`)
- Analyzes time-series player valuations.
- Provides current valuation, peak valuation, historical progression points, nearest valuation at a given historical date, and valuation changes around transfer events.

### Random Source Abstraction (`RandomSource`)
- Pure abstraction supporting `DefaultRandomSource` (production PRNG) and `SeededRandomSource` (deterministic LCG for reproducible testing and daily challenges).

---

# 10. High-Performance Query Architecture

- **PostgreSQL Scale**: Operating against ~7.17M records across 17 tables.
- **Zero Full-Table Scans**: Prohibits `ORDER BY RANDOM()` on massive tables. Instead, uses indexed primary-key offset sampling and bounded batches.
- **Strict Bounding**: Every public query enforces bounded limits (default 20, max 50) and parameter validation to prevent excessive memory usage.

---

# 11. Application Query Services

- `PlayerQueryService`: Bounded search, ID/slug lookup, random selection, position/nationality filtering.
- `ClubQueryService`: Club search, squad lookup, match history, competition filtering.
- `CompetitionQueryService`: Major league queries, domestic competition clubs, and fixture history.
- `MatchQueryService`: Game details, lineups, event timelines, and player appearances.
- `CareerQueryService`: Orchestrates multi-repository hydration into `PlayerCareer` timeline.
- `MarketValueQueryService`: Valuation analytics and historical timeline metrics.
- `TicTacToeQueryService`: High-performance intersection queries (e.g. played for Club A AND Club B, Club + Nationality, Cell validation).

---

# 12. API Layer & Route Handlers

Next.js App Router route handlers protected by Zod schemas:
- `GET /api/players/search?q=&limit=&offset=&position=&nationalityId=&clubId=&isRetired=`
- `GET /api/players/[id]`
- `GET /api/players/[id]/career`
- `GET /api/players/[id]/valuations`
- `GET /api/players/[id]/matches`
- `GET /api/clubs/search?q=&limit=`
- `GET /api/clubs/[id]`
- `GET /api/clubs/[id]/players`
- `GET /api/clubs/[id]/matches`
- `GET /api/competitions/[id]`
- `GET /api/games/[id]`
- `GET /api/games/[id]/lineup`
- `GET /api/games/[id]/events`

---

# 13. Adding a New Football Data Provider

To introduce a new provider (e.g. `Opta` or `API-Football`):

1. Create adapter under `features/football-data/infrastructure/adapters/{provider_name}/`.
2. Define raw Zod schemas for the provider's input format.
3. Implement a mapper converting raw DTOs to canonical `Country`, `Club`, `Player`, and `Transfer` entities.
4. Implement an importer adhering to the `DatasetValidator` and transaction conventions.
5. The rest of the domain, repositories, and game modules require **zero changes**.

---

# 14. Developer Workflow & CLI Commands

```bash
# Validate snapshot integrity without database writes
npm run data:validate [path/to/dataset.json]

# Import and persist snapshot into PostgreSQL
npm run data:import [path/to/dataset.json]

# Inspect active and historical releases
npm run data:release

# Inspect platform health and entity counts
npm run data:stats

# Run query performance benchmark on real 7.17M DB
npx tsx scripts/verify-performance.ts

# Run all data foundation unit and integration tests
npm test
```

---

# 15. Media Licensing & Legal Considerations

- Player photos, club crests, and competition logos are subject to intellectual property and publicity rights.
- Every `MediaAsset` record includes `provider`, `licenseType` (`EDITORIAL`, `PUBLIC_DOMAIN`, `CREATIVE_COMMONS`, `INTERNAL_ASSET`), and `isApprovedForProduction`.
- `MediaService.resolveAssetUrl()` automatically renders dynamic, styled SVG avatar monograms whenever an image lacks approved production licensing.
