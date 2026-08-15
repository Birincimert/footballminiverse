# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Football Domain Architecture

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Football Domain Model & Business Concepts |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the football domain model of FootballMiniverse.

FootballMiniverse is fundamentally a football-focused platform.

Therefore, football concepts must be modeled explicitly and consistently across the entire system.

Games must not independently invent their own definitions of:

- Player
- Club
- Country
- National Team
- Competition
- Season
- Position
- Career
- Squad
- Transfer
- Statistics

The football domain provides a shared language for the entire platform.

---

# 2. Core Principle

> **FootballMiniverse owns its football domain model. External football APIs are data providers, not domain authorities.**

External providers may supply football data.

However:

```text
External API
    ↓
Provider Adapter
    ↓
Football Domain
    ↓
Games
```

must remain the architectural direction.

Never:

```text
Game
    ↓
External API Schema
```

---

# 3. Why a Football Domain Exists

Without a shared football domain, different games may eventually define the same concept differently.

For example:

```text
Game A:
Player.position = "ST"

Game B:
Player.position = "Forward"

Game C:
Player.position = "Centre Forward"

Game D:
Player.position = "CF"
```

This creates unnecessary inconsistency.

Instead:

```text
External Data
     ↓
Normalization
     ↓
Football Domain
     ↓
All Games
```

The domain provides a consistent internal representation.

---

# 4. Domain Boundaries

The football domain is responsible for:

```text
Players
Clubs
Countries
National Teams
Competitions
Seasons
Positions
Career History
Transfers
Squads
Football Statistics
Football Relationships
```

The football domain is NOT responsible for:

```text
Game Sessions
Game Scores
User Authentication
Achievements
Leaderboards
UI Rendering
Pack Reveal Animation
Game-Specific Rules
```

Those belong to other platform domains.

---

# 5. Core Domain Concepts

The initial football domain contains:

```text
Player
Club
Country
National Team
Competition
Season
Position
Career Entry
Transfer
Squad
Manager
Stadium
Statistic
```

Additional entities may be introduced when justified by product requirements.

Do not create entities merely because an external API exposes them.

---

# 6. Player

The Player is one of the most important football domain entities.

Conceptually:

```text
Player
├── Identity
├── Personal Information
├── Football Attributes
├── Career
├── Nationality
└── Statistics
```

A player represents a footballer as a domain entity, not merely an API response object.

---

# 7. Player Identity

A player must have a stable internal identity.

Conceptually:

```text
PlayerId
```

must uniquely identify the FootballMiniverse representation of a player.

The internal ID must not blindly equal an external provider's ID.

---

# 8. External Player Identity

A player may have multiple external identifiers.

Example:

```text
FootballMiniverse Player
        │
        ├── Provider A ID
        ├── Provider B ID
        └── Provider C ID
```

Therefore external identifiers should be represented separately.

This allows provider replacement.

---

# 9. Player Name

A player may have:

```text
Full Name
Display Name
Short Name
Known As
```

The domain should distinguish these when the data source provides meaningful differences.

Games should generally use the appropriate display representation rather than reconstructing names themselves.

---

# 10. Player Nationality

A player may have one or more nationality relationships.

Nationality must not be confused with:

```text
National Team
```

For example:

```text
Player
   ↓
Nationality
   ↓
Country
```

is a different relationship from:

```text
Player
   ↓
Represents
   ↓
National Team
```

---

# 11. Country

Country represents a geographic/political football-related country entity.

Examples:

```text
Türkiye
Brazil
Argentina
England
Germany
Spain
```

A country may have:

```text
CountryId
Name
Code
Flag
```

where appropriate.

---

# 12. Country vs National Team

These concepts must remain separate.

```text
Country
    ↓
Geographical / Identity Concept

National Team
    ↓
Football Representation
```

For example:

```text
Türkiye
```

is a country.

```text
Türkiye National Football Team
```

is a national team.

---

# 13. National Team

A National Team represents a footballing side representing a country.

Conceptually:

```text
NationalTeam
├── NationalTeamId
├── CountryId
├── Name
├── ShortName
└── Historical Identity
```

A national team may have relationships with:

```text
Players
Managers
Competitions
Matches
```

as the domain evolves.

---

# 14. Player Representation

A player's relationship with a national team must be modeled independently from nationality.

Conceptually:

```text
Player
   │
   ├── nationality → Country
   │
   └── represented → National Team
```

This distinction is important for games involving:

```text
Countries
National Teams
International Careers
```

---

# 15. Club

A Club represents a football club.

Examples:

```text
Galatasaray
Trabzonspor
Real Madrid
Manchester United
Bayern Munich
```

A club may have:

```text
ClubId
Name
ShortName
Country
Logo
Stadium
FoundedYear
```

where data is available and useful.

---

# 16. Club Identity

A club must have a stable internal identity.

External provider IDs must not be treated as the universal FootballMiniverse identity.

Conceptually:

```text
ClubId
```

is the authoritative internal identifier.

---

# 17. Club and Country

A club may have a primary country relationship.

```text
Club
   ↓
Country
```

This is different from:

```text
Club
   ↓
Competition
```

A club can participate in competitions that are not identical to its country.

---

# 18. Club Name Changes

Historical club identities may be complicated by:

- renaming,
- mergers,
- ownership changes,
- relocations,
- rebranding.

The system must not assume that every name change represents a completely new football entity.

Historical identity rules should be introduced when required by the data source and product.

---

# 19. Team vs Club

The domain should avoid treating:

```text
Team
```

and:

```text
Club
```

as universally interchangeable.

A club may operate multiple teams or squads.

For example:

```text
Club
 ├── First Team
 ├── Reserve Team
 └── Youth Teams
```

Games requiring a competitive squad should explicitly define which team representation they use.

---

# 20. Competition

A Competition represents an organized football competition.

Examples:

```text
Premier League
La Liga
UEFA Champions League
Super Lig
World Cup
```

A competition may contain:

```text
CompetitionId
Name
Country
Type
Season
```

depending on requirements.

---

# 21. Competition Types

Possible categories include:

```text
Domestic League
Domestic Cup
Continental Club Competition
International Tournament
International Qualifier
Friendly Competition
Youth Competition
```

The exact taxonomy should remain extensible.

---

# 22. Season

A Season represents a football competition period.

Examples:

```text
2024/25
2025/26
2026/27
```

A season must not be represented merely as a string throughout the application.

It should have a consistent domain representation.

---

# 23. Season and Competition

A competition may have many seasons.

```text
Premier League
    ├── 2024/25
    ├── 2025/26
    └── 2026/27
```

The combination:

```text
Competition + Season
```

is often more meaningful than either concept individually.

---

# 24. Competition Season

Where necessary, the domain may use a concept equivalent to:

```text
CompetitionSeason
```

to represent:

```text
One competition
during
One season
```

This becomes particularly important for:

```text
Squads
Statistics
Standings
Player Participation
```

---

# 25. Position

Position represents a football role.

Possible normalized positions include:

```text
Goalkeeper
Defender
Midfielder
Forward
```

More detailed positions may include:

```text
Centre Back
Left Back
Right Back
Defensive Midfielder
Central Midfielder
Attacking Midfielder
Left Winger
Right Winger
Striker
Second Striker
```

The exact taxonomy must remain controlled by FootballMiniverse.

---

# 26. Position Hierarchy

Positions should support hierarchy.

Conceptually:

```text
Position
├── Goalkeeper
├── Defender
│   ├── Centre Back
│   ├── Left Back
│   └── Right Back
├── Midfielder
│   ├── Defensive Midfielder
│   ├── Central Midfielder
│   └── Attacking Midfielder
└── Forward
    ├── Winger
    └── Striker
```

This allows games to query positions at different levels.

---

# 27. Position Normalization

External APIs may provide:

```text
GK
CB
LB
RB
CM
DM
AM
LW
RW
ST
```

These must be normalized into the FootballMiniverse position model.

Games should not need to understand every provider's abbreviations.

---

# 28. Multiple Positions

A player may have multiple positions.

Therefore:

```text
Player.position
```

should not necessarily be a single immutable value.

Conceptually:

```text
Player
   ↓
Player Positions
   ├── Primary Position
   ├── Secondary Position
   └── Historical Positions
```

---

# 29. Position Context

A player's position may depend on:

```text
Season
Club
Manager
Tactical System
Match
```

Therefore a simple global position may be insufficient for advanced features.

The domain should be capable of representing contextual positions later.

---

# 30. Career

Career represents a player's football history.

Conceptually:

```text
Player
   ↓
Career
   ↓
Career Entries
```

A career entry may represent:

```text
Club
Season
Role
Competition
Appearances
Goals
```

depending on available data.

---

# 31. Career Entry

A Career Entry represents a player's participation with a football organization during a period.

Conceptually:

```text
CareerEntry
├── Player
├── Club
├── Season
├── Start
├── End
├── Position
└── Statistics
```

The exact structure depends on the source data.

---

# 32. Career vs Transfer

These are different concepts.

```text
Career
    ↓
"What happened during the player's football history?"
```

while:

```text
Transfer
    ↓
"What movement occurred between clubs?"
```

A career may contain information that is not itself a transfer.

---

# 33. Transfer

A Transfer represents a movement of a player between football organizations.

Conceptually:

```text
Transfer
├── Player
├── From Club
├── To Club
├── Date
├── Season
├── Transfer Type
└── Fee Information
```

Some fields may be unknown.

Unknown must not automatically become:

```text
0
```

or:

```text
false
```

when the source simply lacks information.

---

# 34. Transfer Types

Potential transfer types include:

```text
Permanent
Loan
Free Transfer
Return From Loan
Retirement
Release
Unknown
```

The domain should remain extensible.

---

# 35. Transfer Fees

Transfer fees may have different levels of certainty.

Possible states:

```text
Known
Estimated
Undisclosed
Unknown
Not Applicable
```

The system must distinguish:

```text
Unknown
```

from:

```text
Zero
```

---

# 36. Market Value

Market value is different from transfer fee.

```text
Market Value
    ↓
Estimated player valuation

Transfer Fee
    ↓
Transaction amount
```

They must never be treated as the same property.

---

# 37. Market Value History

Market value may change over time.

Therefore:

```text
Player.marketValue
```

may be insufficient for historical analysis.

A future model may represent:

```text
MarketValueSnapshot
├── Player
├── Value
├── Currency
└── Date
```

This is important for:

```text
Player Modal
Squad Builder
Transfer Planning
Historical Games
```

---

# 38. Currency

Money values must include currency information.

Never assume:

```text
value = USD
```

or:

```text
value = EUR
```

without explicit domain context.

Conceptually:

```text
Money
├── Amount
└── Currency
```

---

# 39. Squad

A Squad represents a collection of players associated with a team for a specific football context.

A squad should generally be contextualized by:

```text
Club / National Team
Season
Competition
Team Type
```

---

# 40. Squad vs Club

A club is an organization.

A squad is a footballing collection of players representing that organization in a particular context.

Therefore:

```text
Club
    ≠
Squad
```

Example:

```text
Real Madrid
   ↓
2026/27 First Team Squad
```

---

# 41. Squad Membership

A player's membership in a squad may have:

```text
Player
Club
Season
Competition
Squad Type
Status
```

This allows games to answer questions such as:

```text
"Who was in this team's squad during this season?"
```

---

# 42. Current Squad

"Current squad" is a dynamic concept.

The system must avoid hard-coding the current squad into game logic.

Instead:

```text
Current Date
   +
Competition Context
   +
Club
   ↓
Current Squad
```

where the data provider supports it.

---

# 43. Historical Squad

Historical squads must be queryable where the data is available.

Examples:

```text
Galatasaray 2024/25 Squad
Real Madrid 2017/18 Squad
Barcelona 2010/11 Squad
```

This is important for:

```text
Career Path
Lineup Guess
Historical Trivia
Tic-Tac-Toe
```

---

# 44. Player Statistics

Statistics belong to the football domain.

Potential statistics include:

```text
Appearances
Starts
Minutes
Goals
Assists
Cards
Clean Sheets
Shots
Passes
Tackles
```

The actual supported statistics depend on available data.

---

# 45. Statistics Context

A statistic must have context.

For example:

```text
Goals = 10
```

is insufficient without knowing:

```text
Which competition?
Which season?
Which club?
Which team?
```

Conceptually:

```text
Statistic
├── Player
├── Season
├── Competition
├── Club
└── Values
```

---

# 46. Aggregated Statistics

The system may support aggregated statistics such as:

```text
Career Goals
Career Appearances
Season Goals
Club Goals
Competition Goals
```

Aggregations should be derived from authoritative underlying data where possible.

Avoid manually duplicating derived values unnecessarily.

---

# 47. Player Data Quality

Football data may be incomplete.

The domain must support:

```text
Known
Unknown
Not Applicable
Estimated
```

where meaningful.

Do not invent missing football data.

---

# 48. Null vs Unknown

The application must distinguish between:

```text
No Value Exists
```

and:

```text
Value Exists But Is Unknown
```

This is particularly important for:

```text
Transfer Fee
Market Value
Birth Information
Statistics
Career Dates
```

---

# 49. Data Normalization

External provider data must be normalized before entering the domain.

Conceptually:

```text
External DTO
    ↓
Mapping
    ↓
Validation
    ↓
Normalization
    ↓
Domain Model
```

The domain must not leak provider-specific representations.

---

# 50. Provider Independence

The football domain must not depend directly on:

```text
API-Football
Sofascore
Transfermarkt
ESPN
Opta
Any Future Provider
```

A provider may be replaced without rewriting game logic.

---

# 51. Provider Adapter

External providers should be isolated behind adapters.

Conceptually:

```text
Football Domain
       ↑
Provider Interface
       ↑
Provider Adapter
       ↑
External API
```

The domain consumes normalized football information.

---

# 52. Provider DTOs

External API response objects must remain outside the core domain.

Bad:

```text
Player = ApiFootballPlayerResponse
```

Preferred:

```text
ApiFootballPlayerResponse
        ↓
Mapper
        ↓
FootballPlayer
```

---

# 53. Multiple Providers

The architecture should allow multiple football data providers.

Example:

```text
Football Data Provider
        │
   ┌────┴────┐
   │         │
Provider A  Provider B
```

A provider may be used for:

```text
Players
Clubs
Transfers
Statistics
```

while another may provide additional information.

---

# 54. Provider Source Metadata

Where appropriate, domain records may retain source metadata.

Example:

```text
External Source
External Identifier
Retrieved At
```

This supports:

```text
Debugging
Synchronization
Data Auditing
Provider Migration
```

---

# 55. Data Freshness

Football data changes continuously.

Examples:

```text
Transfers
Squads
Market Values
Player Clubs
Competition Standings
```

The system must distinguish between:

```text
Current Data
Historical Data
Cached Data
Session Snapshot
```

---

# 56. Current vs Historical Data

A game must explicitly define whether it requires:

```text
Current
```

or:

```text
Historical
```

football data.

For example:

```text
Squad Builder
→ Current Squad

Career Path
→ Historical Career

Historical Lineup
→ Historical Squad
```

---

# 57. Data Snapshotting

When a game requires consistency, the required football data should be snapshotted for the duration of the game session.

Example:

```text
Game Start
    ↓
Load Target Player
    ↓
Create Session Snapshot
    ↓
Game Continues
```

This prevents external data changes from altering an active session.

---

# 58. Football Search

FootballMiniverse will require powerful football search functionality.

Potential searches include:

```text
Player Name
Club Name
Country
Position
Competition
```

Games may use shared search services.

---

# 59. Player Search

Player search should support:

```text
Name
Known As
Club
Position
Nationality
```

where data is available.

Search results should be normalized domain representations.

---

# 60. Search Result Context

Search results may include:

```text
Player
Current Club
Position
Nationality
Avatar / Face
```

but the search service must not become responsible for game rules.

---

# 61. Player Face / Image

Player images are presentation-oriented football data.

A player may have:

```text
Portrait
Avatar
Provider Image
Fallback Image
```

The domain may reference image metadata without coupling itself to UI components.

---

# 62. Image Provider Independence

Do not hard-code external image URLs throughout the frontend.

Prefer:

```text
Player Image Reference
        ↓
Image Resolution Layer
        ↓
Provider / CDN
```

This allows future changes.

---

# 63. Logos

Clubs and national teams may have logo/crest assets.

The domain may expose:

```text
Logo Reference
```

while the presentation layer determines how to render it.

---

# 64. Football Relationships

Important relationships include:

```text
Player ───── Nationality ───── Country

Player ───── Represents ───── National Team

Player ───── Career ───── Club

Club ───── Located In ───── Country

Club ───── Participates In ───── Competition

Competition ───── Has ───── Season

Player ───── Member Of ───── Squad

Player ───── Transfer ───── Club
```

These relationships are foundational to many FootballMiniverse games.

---

# 65. Game Examples Using the Domain

### Football Tic-Tac-Toe

May require:

```text
Player
Club
Country
National Team
Eligibility
```

---

### Guess The Player

May require:

```text
Player
Position
Nationality
Club
Career
Statistics
```

---

### Career Path

May require:

```text
Player
Career
Club
Season
Transfer
```

---

### Lineup Guess

May require:

```text
Club
Squad
Season
Player
Position
```

---

### Football Wordle

May require:

```text
Player
Nationality
Club
Position
Age
Statistics
```

---

### Squad Builder

May require:

```text
Club
Squad
Player
Position
Market Value
Statistics
```

---

### Transfer Planning

May require:

```text
Player
Club
Position
Market Value
Contract Information
Transfer History
```

where the required data is available.

---

# 66. Domain Rules vs Game Rules

The football domain owns football truths.

Examples:

```text
Is this a club?
What country is this club associated with?
What position does this player have?
Which club did this player play for?
What competition was this?
```

The game owns gameplay truths.

Examples:

```text
Does this answer count?
Did the player win?
How many points should this move give?
Has the user completed the puzzle?
```

---

# 67. Example Separation

Bad:

```text
FootballPlayer
    ↓
calculateWordleScore()
```

Preferred:

```text
FootballPlayer
    ↓
Football Domain

FootballWordle
    ↓
calculateScore()
```

The football entity should not know that Wordle exists.

---

# 68. Domain Services

Some football operations may not naturally belong to one entity.

Examples:

```text
PlayerCareerService
SquadService
PlayerEligibilityService
FootballSearchService
TransferHistoryService
```

These should be introduced only when behavior genuinely belongs to the football domain.

---

# 69. Eligibility

Player eligibility is an important reusable domain capability.

Examples:

```text
Played for Club
Was Born in Country
Represented National Team
Played Position
Was in Squad
Played During Season
```

Games can use these domain facts to construct puzzles.

---

# 70. Eligibility Queries

Conceptually:

```text
Player
   ↓
Eligibility Query
   ↓
Boolean / Match Result
```

Examples:

```text
HasPlayedFor(player, club)
HasNationality(player, country)
Represented(player, nationalTeam)
WasInSquad(player, squad)
PlayedPosition(player, position)
```

These should be reusable across games.

---

# 71. Football Graph Concept

FootballMiniverse can conceptually be understood as a graph:

```text
                Country
               /       \
              /         \
         National       Club
          Team           │
             \           │
              \          │
               \       Player
                \      /   \
                 \    /     \
                 Career     Position
                    │
                  Season
                    │
              Competition
```

This graph-like nature is useful for games based on relationships.

---

# 72. Relationship-Driven Games

Many future games may be built from football relationships rather than isolated statistics.

Examples:

```text
Player ↔ Club
Player ↔ Country
Player ↔ National Team
Player ↔ Competition
Player ↔ Player
Club ↔ Club
```

This makes the football domain one of the most reusable parts of the platform.

---

# 73. Historical Accuracy

Historical football games must not rely blindly on current data.

For example:

```text
"Who played for Club X in 2015?"
```

must use historical context.

A player's current club must not overwrite historical relationships.

---

# 74. Temporal Modeling

Football relationships may be time-dependent.

Examples:

```text
Player → Club
Player → Position
Player → Market Value
Player → Squad
```

Therefore the domain should support temporal data where necessary.

---

# 75. Current Club

"Current Club" should be treated as a derived/current relationship rather than permanent player identity.

Conceptually:

```text
Player
   ↓
Current Club
```

is based on the latest known football data.

Historical relationships remain separate.

---

# 76. Retirement

A retired player remains a valid football domain entity.

Retirement must not delete:

```text
Career
Statistics
Historical Clubs
National Team History
```

The player may simply have:

```text
Current Status = Retired
```

where supported.

---

# 77. Player Status

Possible statuses may include:

```text
Active
Retired
Unknown
```

Additional states may be added only when required.

---

# 78. Data Ingestion

Football data enters the platform through an ingestion pipeline.

Conceptually:

```text
External Provider
      ↓
Fetch
      ↓
Provider DTO
      ↓
Validation
      ↓
Normalization
      ↓
Mapping
      ↓
Domain
      ↓
Persistence / Cache
```

---

# 79. Data Ingestion Must Be Idempotent

Repeated synchronization must not create duplicate football entities.

For example:

```text
Provider Player ID = 123
```

must consistently resolve to the same internal player identity.

---

# 80. Entity Matching

When multiple providers are used, entity matching may be required.

Example:

```text
Provider A:
Player 123

Provider B:
Player 456
```

may represent the same real-world player.

The system must have a controlled identity-mapping strategy.

---

# 81. No Blind Deduplication

Never automatically merge football entities based solely on:

```text
Same Name
```

because multiple real players may share the same name.

Matching should use multiple signals where possible.

---

# 82. Data Provenance

When football data matters for gameplay or user-facing information, the system should be able to determine:

```text
Where did this data come from?
When was it retrieved?
Which provider supplied it?
```

This is especially important for:

```text
Market Value
Transfer Fee
Statistics
Current Squad
```

---

# 83. API Licensing

Football data providers may have licensing and usage restrictions.

The architecture must treat provider licensing as a first-class engineering constraint.

Before integrating a provider, verify:

```text
Commercial Usage
Caching Rules
Redistribution Rules
Image Usage
Attribution Requirements
Rate Limits
API Limits
```

Do not assume that publicly accessible data is automatically free to redistribute.

---

# 84. Provider Selection

The provider decision must be based on:

```text
Coverage
Accuracy
Historical Data
Current Data
Player Images
Club Logos
Rate Limits
Pricing
Licensing
Reliability
API Quality
```

The cheapest provider is not automatically the best provider.

---

# 85. Football Data as Infrastructure

Games should not repeatedly fetch the same football data independently.

Bad:

```text
Wordle → API
Career → API
Lineup → API
TicTacToe → API
```

Preferred:

```text
                 Football Data Layer
                         │
       ┌─────────────────┼─────────────────┐
       │                 │                 │
    Wordle           Career            Lineup
```

This reduces:

- API usage,
- latency,
- duplication,
- provider coupling.

---

# 86. Caching

Football data should be cached according to its freshness requirements.

Potential categories:

```text
Static
Semi-Static
Frequently Changing
Live
```

Examples:

```text
Country → Static
Club Logo → Semi-Static
Player Biography → Semi-Static
Current Squad → Frequently Changing
Live Match Data → Live
```

Caching strategy must follow data volatility.

---

# 87. Cache Authority

A cache is not automatically authoritative.

The system must know whether a value is:

```text
Cached
Fresh
Stale
Authoritative
```

where relevant.

---

# 88. Football Data Availability

Games must gracefully handle incomplete football data.

A game requiring:

```text
Player Career
```

must not silently continue if career data is unavailable.

Instead:

```text
Unavailable Data
    ↓
Controlled Fallback
```

or:

```text
Game Cannot Start
```

depending on the game.

---

# 89. Data Quality for Games

Different games may require different levels of data quality.

For example:

```text
Guess The Player
→ Basic player identity may be enough

Career Path
→ Historical career must be reliable

Squad Builder
→ Current squad must be sufficiently fresh

Transfer Planning
→ Market values and transfer data need stronger guarantees
```

---

# 90. Domain Stability

The football domain should evolve slowly.

New games should preferably consume existing domain concepts.

Do not modify a core football entity merely to satisfy one game unless the change represents a genuine football-domain requirement.

---

# 91. Domain Extension Rule

Before adding a new football domain concept, ask:

1. Is this a real football concept?
2. Is it used by multiple features?
3. Does it have independent identity?
4. Does it have independent lifecycle?
5. Does modeling it improve correctness?

If the answer is mostly no, it may belong in a game-specific module instead.

---

# 92. Avoid Overengineering

The domain should not initially model every football concept imaginable.

Do not create:

```text
Referee
Agent
ContractClause
TacticalInstruction
MatchEvent
Weather
Injury
TrainingSession
```

unless an actual product requirement justifies them.

The domain must grow with the product.

---

# 93. Domain Language

The following terminology must remain consistent:

```text
Player
Club
Country
National Team
Competition
Season
Position
Career
Transfer
Squad
Market Value
Statistic
```

AI agents must not casually rename these concepts.

---

# 94. AI Implementation Rule

Before implementing football-related functionality, an AI agent must determine:

1. Which football domain concepts are involved?
2. Does the required concept already exist?
3. Can an existing domain service answer the question?
4. Is the data current or historical?
5. What source provides the data?
6. Does the source expose enough information?
7. Does the game need a snapshot?
8. Is the operation domain logic or game logic?

Only then should implementation begin.

---

# 95. AI Anti-Patterns

AI agents must NOT:

- use provider DTOs directly in game logic,
- treat external IDs as internal IDs,
- equate nationality with national-team representation,
- equate market value with transfer fee,
- treat current club as permanent player identity,
- overwrite historical career data with current data,
- assume missing data means zero,
- assume same-name players are identical,
- duplicate football API calls in every game,
- invent football facts when provider data is missing,
- place game-specific scoring inside football entities,
- create unnecessary football entities,
- hard-code provider-specific position codes throughout the application.

---

# 96. Example Domain Flow

A typical game request may follow:

```text
Game
 ↓
Application Service
 ↓
Football Domain Query
 ↓
Football Repository
 ↓
Normalized Football Data
 ↓
Game Rule
 ↓
Game Result
```

The football domain provides facts.

The game interprets those facts according to its rules.

---

# 97. Example: Tic-Tac-Toe Eligibility

Suppose the board requires:

```text
Club A
Country B
```

The game asks:

```text
Can Player X satisfy this condition?
```

The football domain provides:

```text
Player X
   ↓
Played For Club A = true
   ↓
Nationality Country B = true
```

The game decides:

```text
Valid Move = true
```

The football domain does not know that this is Tic-Tac-Toe.

---

# 98. Example: Career Path

The game asks:

```text
What clubs did Player X play for chronologically?
```

The football domain returns:

```text
Club A
 ↓
Club B
 ↓
Club C
 ↓
Club D
```

The game converts this into:

```text
Career Path Puzzle
```

The domain remains unaware of the puzzle mechanics.

---

# 99. Example: Squad Builder

The application requests:

```text
Current squad for Club X
```

The football domain resolves:

```text
Club
 ↓
Current Squad
 ↓
Players
 ↓
Positions
 ↓
Relevant Metadata
```

The UI then presents the squad.

---

# 100. Domain as Shared Football Truth

The most important architectural rule is:

> **The football domain provides facts; games provide interpretation.**

For example:

```text
Football Domain:
"Player X played for Club Y."

Game:
"Therefore Player X is a valid answer."
```

This distinction must remain intact.

---

# 101. Final Domain Model

The initial conceptual model is:

```text
                         COUNTRY
                        /       \
                       /         \
              NATIONAL TEAM     CLUB
                    │             │
                    │             │
                    └──── PLAYER ─┘
                           │
                ┌──────────┼───────────┐
                │          │           │
             CAREER     POSITION    STATISTICS
                │                      │
                │                      │
             SEASON              COMPETITION
                │                      │
                └──────────┬───────────┘
                           │
                         SQUAD
                           │
                        TRANSFER
```

This is a conceptual model, not a final relational database diagram.

---

# 102. Architectural North Star

FootballMiniverse should be able to change football data providers without changing the games.

The desired architecture is:

```text
               EXTERNAL FOOTBALL WORLD
                         │
                         ▼
                PROVIDER ADAPTERS
                         │
                         ▼
                 NORMALIZATION
                         │
                         ▼
                FOOTBALL DOMAIN
                         │
          ┌──────────────┼──────────────┐
          │              │              │
       GAME A          GAME B         GAME C
          │              │              │
          └──────────────┼──────────────┘
                         ▼
                    PLATFORM
                         │
                         ▼
                       USERS
```

---

# 103. Final Principle

> **External APIs provide data. FootballMiniverse provides meaning.**

The Football Domain is the stable football vocabulary of the entire platform.

Games must consume this shared vocabulary instead of creating their own isolated versions of the football world.

The domain should remain:

```text
Consistent
Provider-Agnostic
Historically Aware
Extensible
Testable
Data-Quality Conscious
Game-Agnostic
```

while remaining intentionally smaller than the entire football universe.

---

# 104. Domain Growth Principle

The Football Domain should grow according to real product requirements:

```text
Product Requirement
        ↓
Football Concept
        ↓
Domain Evaluation
        ↓
Model Only If Justified
```

Never:

```text
External API Has Field
        ↓
Automatically Add Domain Entity
```

FootballMiniverse is building a football product, not mirroring an API.

---

# 105. Closing Rule

Every football-related feature must answer:

> **"What is the football truth, and what is the game's interpretation of that truth?"**

If that distinction is clear, the architecture remains maintainable as FootballMiniverse grows from a collection of minigames into a complete football gaming platform.