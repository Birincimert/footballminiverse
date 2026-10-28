# Football Tic-Tac-Toe — Game System Specification & Architecture

## 1. Overview & Vision
Football Tic-Tac-Toe is an intellectual grid-based football trivia game where players place world-class footballers at the intersection of two footballing criteria (such as Club, Nationality, Position, or Competition). The objective is to claim 9 cells and form winning 3-in-a-row lines (3 horizontal rows, 3 vertical columns, and 2 diagonals) with the highest score and accuracy.

---

## 2. Core Game Rules & 3×3 Grid Model

The game is played on a 3×3 matrix:

```
                       Column 0           Column 1           Column 2
                    [ Criterion C0 ]   [ Criterion C1 ]   [ Criterion C2 ]
Row 0 [ Criterion R0 ] |     Cell(0,0)    |     Cell(0,1)    |     Cell(0,2)    |
Row 1 [ Criterion R1 ] |     Cell(1,0)    |     Cell(1,1)    |     Cell(1,2)    |
Row 2 [ Criterion R2 ] |     Cell(2,0)    |     Cell(2,1)    |     Cell(2,2)    |
```

### Supported Criteria Types:
1. **CLUB**: Real-world football clubs (e.g. Real Madrid, FC Barcelona, Manchester United, Arsenal, Bayern Munich, etc.) verified via `player_clubs` history and current club associations.
2. **NATIONALITY**: Canonical national team representation (e.g. Brazil, Argentina, France, Germany, Spain, Italy, England, Netherlands, etc.) verified via ISO-2/3 country codes.
3. **POSITION**: Canonical tactical position categories: `Goalkeeper`, `Defender`, `Midfielder`, `Forward`.
4. **COMPETITION / TROPHY**: Validated against real-world competition appearances and major tournament honors.

### Selection & Duplicate Rules:
- A chosen footballer is **VALID** for `Cell(r, c)` if and only if they satisfy **BOTH** `RowCriterion[r]` and `ColCriterion[c]`.
- **No Duplicate Rule**: A player placed on the board cannot be used in another cell within the same game session.
- **Permanent Placement**: Once a cell is claimed with a valid footballer, it is locked for the remainder of that match.

---

## 3. Board Generation & Solvability Assurance

To guarantee player satisfaction and eliminate unwinnable scenarios:

1. **Criteria Sampling**: Distinct row and column criteria are selected from curated difficulty pools (`TIER_1_CLUBS`, `TIER_2_CLUBS`, `TIER_1_NATIONS`, `TIER_2_NATIONS`, `POSITION_CRITERIA`).
2. **Intersection Solvability Verification**: The `TicTacToeGenerator` queries `TicTacToeQueryService` for every $(r, c)$ intersection to verify that at least $N$ candidates exist in the dataset:
   - **Easy**: $\ge 8$ valid candidate footballers per cell.
   - **Medium**: $\ge 4$ valid candidate footballers per cell.
   - **Hard**: $\ge 2$ valid candidate footballers per cell.
   - **Expert**: $\ge 1$ valid candidate footballer per cell.
3. **Deterministic Seeded PRNG**: Random sampling is driven by `SeededRandomSource` and a 32-bit FNV-1a hash algorithm (`hashSeed`). For any given seed string, the identical solvable board is deterministically generated.

---

## 4. Daily Challenge Architecture

The Daily Challenge mode produces a single, universally shared puzzle per calendar day:

```
Calendar Date (e.g., "2026-08-17")
  ↓
dailyChallengeService.getDailyDateKey(date) → "2026-08-17"
  ↓
dailyChallengeService.getDailySeed(date, "football-tic-tac-toe") → "daily_2026-08-17_football-tic-tac-toe"
  ↓
TicTacToeGenerator.generate({ seed, difficulty: "medium", mode: "daily" })
  ↓
Deterministic Solvable Board
```

All users across the globe receive the exact same board without requiring server-side state synchronization.

---

## 5. Scoring Engine & Formula

Score is computed authoritatively by `ScoringEngine` using the following exact mathematical model:

$$\text{Raw Base Score} = (\text{Correct Moves} \times 100) + (\text{Completed Lines} \times 250)$$

$$\text{Accuracy Bonus} = \text{Raw Base Score} \times \left(\frac{\text{Accuracy}\%}{100}\right) \times 0.20$$

$$\text{Speed Bonus} = \text{Raw Base Score} \times \min\left(\frac{T_{\text{target}} - T_{\text{elapsed}}}{T_{\text{target}}}, 0.50\right) \times 0.25$$

$$\text{Total Score} = \max\left(0, \lfloor(\text{Raw Base Score} + \text{Accuracy Bonus} + \text{Speed Bonus}) \times M_{\text{difficulty}}\rfloor + \text{Streak Bonus} - \text{Hint Penalty}\right)$$

### Difficulty Multipliers ($M_{\text{difficulty}}$):
- **Easy**: $1.0\times$ (Hint Penalty: 25 pts/hint)
- **Medium**: $1.5\times$ (Hint Penalty: 50 pts/hint)
- **Hard**: $2.0\times$ (Hint Penalty: 75 pts/hint)
- **Expert**: $3.0\times$ (Hint Penalty: 100 pts/hint)

---

## 6. Progressive Hint System

When players require assistance, the hint system offers three structured clue tiers:
- **Level 1 (General Clue)**: Contextual hint on nationality or general international status (e.g. *"The candidate represents national team code: BR"*).
- **Level 2 (Tactical Clue)**: Positional and tactical specialty guidance (e.g. *"A valid player for this cell plays as a Forward"*).
- **Level 3 (Era & Tournament Clue)**: High-level tournament, European competition, or era clue without revealing the exact identity.

---

## 7. Media & PlayerAvatar Fallback Integration

To maintain 100% legal safety under zero-risk CC0 / Public Domain licensing:
- Verified CC0/PDM portraits are resolved via `MediaResolver` when available.
- For all other players, `PlayerAvatar` renders an athletic UI fallback displaying:
  1. Official nation flag emoji / asset.
  2. Two-letter stylized monogram avatar with high-contrast palette.
  3. Tactical position badge.

---

## 8. Singleplayer Session Timer, Stats & Result Share Card (V3)

### Session Elapsed Timer & Accuracy Summary
- **Elapsed Time Tracking**: In Singleplayer and Daily modes, the session timer starts on the player's first meaningful game action (cell selection, move submission, or hint request), accumulates across the session via real wall-clock delta (`Date.now()`), and freezes immediately when the 9th cell is solved (`status === "COMPLETED"`).
- **Statistics Panel**: The UI displays **Solved (0–9)**, **Score**, **Accuracy (%)**, **Elapsed Time (`MM:SS`)**, and a unified breakdown (`Accuracy: %64 | Correct: 16 | Wrong: 9 | Total: 25`). The legacy "Lines" counter has been removed from all UI surfaces while remaining intact inside `ScoringEngine` for line-completion bonus calculation.

### Spoiler-Free Result Share Card
Players can share their localized conquest summary with accurate cell-level emoji representation (`🟩` for cells solved with 0 wrong attempts on that cell, `🟥` for cells that had wrong attempts or remained unsolved) and the canonical game URL (`/games/football-tic-tac-toe`):

```text
⚽ FootballMiniverse Tic-Tac-Toe

🏆 Skor: 5307 puan
🎯 İsabet: %64
✅ Doğru: 16 | ❌ Yanlış: 9
⏱️ Süre: 02:37

🟩🟩🟥
🟩🟩🟩
🟥🟩🟩

🔥 Haydi, sana meydan okuyorum! Bu tabloyu benden daha iyi tamamlayabilir misin?

🎮 Benimle oyna: https://footballminiverse.com/games/football-tic-tac-toe
```

---

## 9. Local Multiplayer Mode (Pass-and-Play)

Local Multiplayer (`mode: "local-multiplayer"`) enables two teams to compete head-to-head on the same device:
- **Team Setup**: Configurable **Blue Team** (`🔵`) and **Red Team** (`🔴`) names (sanitized, max 24 chars, localized defaults) and **Turn Duration** (`15s`, `30s`, `60s`, or `Custom` in seconds/minutes clamped between `5s` and `600s`).
- **Turn & Countdown Lifecycle**: Real-time delta countdown guarded by a monotonic `turnId`. Correct guesses claim the cell for the active team (`ownerTeam: "BLUE" | "RED"`); wrong guesses or timer expiration immediately pass the turn to the opposing team.
- **Win & Draw Evaluation**: The first team to complete a 3-in-a-row line (horizontal, vertical, or diagonal) of their own claimed cells wins the round (`+1` score). If all 9 cells are filled without either team forming a 3-in-a-row line, or if players declare a draw, the round ends in a Draw (`+0` score). Advancing to the next round requires explicit confirmation via the **"Start Next Round"** button.

---

## 10. Custom Mode ("Özel Mod") & Criteria Pool Policy

- **Easy Mode Criteria Policy**: `UEFA Europa League Winner` (`EL`) and `UEFA Europa Conference League Winner` (`UCOL`) are excluded from Easy difficulty while `UEFA Champions League Winner` (`CL`) remains in Easy mode. `EL` and `UCOL` remain available in Medium, Hard, Expert, and Custom Mode.
- **Custom Mode Configuration**: Users can customize the active criteria pool across 7 categories (`Clubs`, `Nationalities`, `Domestic Leagues`, `UEFA Champions League`, `UEFA Europa League`, `UEFA Conference League`, `International Cups`). Selections persist in `localStorage` under `fmv_ttt_custom_settings_v1` with schema validation and corrupt-JSON recovery.

---

## 11. Performance & Data Layer Safeguards

- **0 Client-Side Bulk Ingestion**: The PostgreSQL dataset is never transmitted in bulk to the browser.
- **Server-Side Debounced Search**: `/api/players/search` utilizes parameterized SQL ranking, apostrophe/diacritic normalization (supporting `"Samuel Eto'o"`, `"Eto'o"`, `"Etoo"`, `"Eto’o"`), peak market value tie-breaking (`GREATEST(highestMarketValueEur, marketValueEur)`), and a 150ms client debounce.
- **Small Payload DTOs**: Only lightweight `CandidatePlayerDto` structures are exchanged over HTTP.
- **Database Immutability**: All gameplay operations are strictly read-only on the core football tables.
