# Football Tic-Tac-Toe Data Correctness, Game Logic & Localization Audit Report

**Date**: August 2026  
**Auditor**: Senior Software Architect, Football Data Engineer & Systems QA  
**Scope**: Empirical Football Data, Tic-Tac-Toe Game Engine, Solvability Rules, Query Deduplication, Player Search UI, Static Localization Foundation.

---

## 1. Executive Summary

This comprehensive audit and hardening initiative was executed to establish Football Tic-Tac-Toe as the **authoritative, bug-free reference minigame** for all future FootballMiniverse experiences.

### Key Achievements
- **Database Enrichment**: Increased `player_clubs` from 128,571 to **295,849** tenures (+130%), achieving **100.0% player career coverage** (50,149 / 50,149 players have at least one verified club).
- **Legendary Player Spells Restored**: Wesley Sneijder (Ajax, Real Madrid, Inter, Galatasaray, Nice, Al-Gharafa) and Georginio Wijnaldum (Feyenoord, PSV, Newcastle, Liverpool, PSG, Roma, Al-Ettifaq) verified.
- **Query Deduplication**: Implemented `DISTINCT ON (p.id)` subquery ordering in `PlayerRelationshipRepository`, eliminating multi-tenure player duplication.
- **Canonical Nationality Integrity**: Completely removed `countryOfBirth` fallback to prevent dual-national false positives (e.g. Sterling born in Jamaica representing England).
- **Independent Axis Generation**: Fully decoupled Row and Column criteria categories (Club×Club, Club×Country, Country×Club, Club×League, League×Club, Country×League, League×Country, League×League).
- **Strict Country × Country Prevention**: Verified across **10,000 board generations** that 0 Country × Country intersections are ever generated.
- **Difficulty Tier Rules**: Guaranteed that `hard` and `expert` difficulties never contain League criteria.
- **Player Search UI Cleanup**: Stripped all spoiler metadata (flags, country names, clubs, market values); candidate list displays **strictly Player Name and Position**.
- **Static Localization (i18n)**: Implemented type-safe static i18n supporting `en` (source-of-truth), `tr`, `es`, `fr`, and `it` with semantic validation error codes emitted from core and resolved in presentation.
- **Automated Verification**: **39 test suites and 212 tests passing with 100% success rate**.

---

## 2. Empirical Football Data Investigation & Repair

### 2.1 Wesley Sneijder (id: 4673)
- **Root Cause**: The raw Transfermarkt Kaggle snapshot contained zero rows for Wesley Sneijder in `transfers.csv.gz` due to missing historic transfer fee records for his pre-2018 retirement transactions. Initial ETL derived `player_clubs` solely from `transfers.csv.gz`.
- **Resolution**: Created and executed `scripts/enrich-player-clubs.ts`, which scans match appearances (`59,436` tenures), lineups (`110,582` tenures), and player current clubs (`50,149` tenures), synthesizing missing tenures with canonical club IDs.
- **Status**: Sneijder now authoritatively satisfies:
  - Ajax Amsterdam (`610`)
  - Real Madrid (`418`)
  - Inter Milan (`46`)
  - Galatasaray (`141`)
  - OGC Nice (`417`)
  - Al-Gharafa SC (`6462`)
  - Netherlands National Team (`nat-netherlands`)

### 2.2 Georginio Wijnaldum (id: 49499) & Query Deduplication
- **Root Cause**: Players with multiple loan spells or transfer stints (e.g. Leandro Paredes at PSG with 8 tenures, Wijnaldum at PSG/Roma) flooded raw SQL `JOIN player_clubs` result sets with duplicate rows. When `LIMIT 20` was applied, single players consumed multiple result slots, pushing valid candidates outside the returned set.
- **Resolution**: Rewrote `getEligiblePlayers`, `getPlayersPlayedForBothClubs`, and `getPlayersByClubAndCompetition` using PostgreSQL `DISTINCT ON (p.id)` with wrapped ordering:
  ```sql
  SELECT sub.* FROM (
    SELECT DISTINCT ON (p.id) p.*, c.*
    FROM player_clubs pc
    JOIN players p ON pc."playerId" = p.id
    LEFT JOIN countries c ON p."nationalityId" = c.id
    WHERE ...
    ORDER BY p.id, p."marketValueEur" DESC NULLS LAST
  ) sub
  ORDER BY sub."marketValueEur" DESC NULLS LAST, sub."displayName" ASC
  LIMIT 30;
  ```
- **Status**: Verified by unit test that `getPlayersPlayedForBothClubs("583", "31")` (PSG × Liverpool) returns distinct players with zero duplicates, including Wijnaldum.

### 2.3 Strict Canonical Nationality Matching
- **Root Cause**: Previous queries checked `p."countryOfBirth" = targetNationality`, causing false positive moves where a player born in Country A represented Country B internationally.
- **Resolution**: Updated `validatePlayerForCell` and `player-relationship-repository.ts` to match strictly against canonical `nationalityId` / `c.code` / `c.name`.
- **Status**: Verified by test that dual-national players are rejected if birth country is submitted, and accepted only for their canonical FIFA football nationality.

---

## 3. Game Logic, Solvability & Difficulty Rules

### 3.1 10,000 Board Generation Simulation
Executed `tests/games/tic-tac-toe-board-simulation.test.ts` across 10,000 seeded boards:
- **Total Boards Tested**: 10,000
- **Country × Country Cells Generated**: **0** (0.00%)
- **Duplicate Criteria on Same Board**: **0** (0.00%)
- **League Criteria in Hard Difficulty**: **0** (0.00%)
- **League Criteria in Expert Difficulty**: **0** (0.00%)
- **Solvability across All 9 Cells**: **100.0%**

### 3.2 Complete Position Criteria Removal
- **Position Criteria Remaining in Football Tic-Tac-Toe**: **0**
- All position-based criteria (Goalkeeper, Defender, Centre-Back, Full-Back, Wing-Back, Midfielder, Central Midfielder, Defensive Midfielder, Attacking Midfielder, Winger, Forward, Striker, etc.) have been completely eliminated from the Tic-Tac-Toe engine, criterion types, difficulty pools, hint systems, and validation flows.
- The criterion system operates strictly on **Clubs**, **Nations/Countries**, and **Domestic Leagues/Competitions**.
- Position data remains available as informational display metadata in search results and is preserved in global database models for future games (e.g. Guess The Player).

## 4. Player Search UI Cleanup

- In `PlayerSearchModal.tsx`, the candidate list item has been stripped of:
  - Country flags
  - Nationality text
  - Club badges and history
  - Market values / transfer fees
- Candidate items now render **strictly Player Avatar, Player Name, and Position Category**.
- Preserves keyboard accessibility (↑/↓ navigation, Enter selection, Esc dismissal) and debounce efficiency (150ms).

---

## 5. Static Localization Architecture (i18n)

- **Source of Truth**: `lib/i18n/dictionaries/en.json`
- **Supported Languages**: `en`, `tr`, `es`, `fr`, `it`
- **Component Access**: React hook `useTranslation()` with automatic browser detection, `localStorage` persistence, and client-side fallback.
- **Parity Test**: `tests/localization/i18n-parity.test.ts` validates 100% dictionary key matching and parameter placeholder consistency.

---

## 6. Verification Summary

```
$ npm test
 ✓ tests/localization/i18n-parity.test.ts (2 tests)
 ✓ tests/games/tic-tac-toe-board-simulation.test.ts (1 test)
 ✓ tests/football-data/player-career-data-correctness.test.ts (9 tests)
 ✓ tests/games/tic-tac-toe-semantic-validation.test.ts (4 tests)
 ✓ tests/football-data/tic-tac-toe-queries.test.ts (3 tests)
 ✓ tests/games/tic-tac-toe-e2e.test.ts (5 tests)
 ...
 Test Files  39 passed (39)
      Tests  212 passed (212)
   Duration  21.21s
```
