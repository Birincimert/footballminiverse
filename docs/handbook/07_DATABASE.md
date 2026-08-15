# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Database Architecture

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Database Architecture & Data Model |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the data architecture and database principles of FootballMiniverse.

The database must support the long-term evolution of the platform from a collection of football minigames into a broader football gaming ecosystem.

The system may eventually contain:

- football players,
- clubs,
- national teams,
- competitions,
- seasons,
- player careers,
- statistics,
- squads,
- users,
- game sessions,
- scores,
- achievements,
- collections,
- packs,
- challenges,
- social interactions,
- shared squads,
- leaderboards,
- and other football-related data.

The database must therefore be designed around stable domain concepts rather than around a single external API.

---

# 2. Core Principle

The most important database principle is:

> **FootballMiniverse owns its domain model. External providers do not.**

The architecture is:

```text
External Football Provider
          ↓
     Provider Adapter
          ↓
     Data Mapping
          ↓
FootballMiniverse Domain Model
          ↓
       Database
          ↓
     Application
          ↓
        Users
```

An external API may change.

FootballMiniverse's internal concepts should not need to change merely because a provider changes its response format.

---

# 3. Database Philosophy

The database should prioritize:

1. Correctness
2. Data integrity
3. Clear relationships
4. Queryability
5. Maintainability
6. Extensibility
7. Performance
8. Security

Premature optimization must not compromise the first six.

---

# 4. Initial Database Strategy

FootballMiniverse should use a relational database as its primary source of persistent application data.

The initial domain strongly benefits from relational modeling because entities such as:

```text
Player
Club
Country
Competition
Season
Career
Squad
User
Game
Game Session
Achievement
Collection
```

have meaningful relationships.

The database technology may be selected according to the deployment and infrastructure requirements defined in the technology stack.

The domain model must remain database-provider-aware only where technically necessary.

---

# 5. Source of Truth

FootballMiniverse must distinguish between:

## Internal Source of Truth

Data required by FootballMiniverse itself.

Examples:

```text
Users
Game Sessions
Scores
Saved Squads
Collections
Achievements
User Preferences
```

These are owned by FootballMiniverse.

---

## External Source Data

Information retrieved from football data providers.

Examples:

```text
Player Metadata
Club Metadata
Competition Metadata
Historical Statistics
Market Data
Images
```

These may originate externally.

However, once imported, the application should store the normalized information it actually depends upon.

---

# 6. External Provider Independence

Never design the internal schema directly around an external API response.

Bad:

```text
external_player_id
external_position_code
external_response_json
external_team_object
```

as the primary domain model.

Preferred:

```text
Player
Club
Country
PlayerClubHistory
PlayerPosition
```

with provider-specific mappings kept separately.

---

# 7. Provider Mapping

If external providers are used, provider identity should be represented separately.

Conceptually:

```text
Player
   │
   └── PlayerExternalIdentity
          ├── provider
          └── externalId
```

This allows:

```text
Provider A → Player X
Provider B → Player X
```

to map to the same FootballMiniverse player where the identity can be confidently established.

---

# 8. Canonical Identity

FootballMiniverse should maintain its own internal identifiers.

For example:

```text
player.id
club.id
country.id
competition.id
season.id
user.id
game.id
```

These identifiers must not depend on external provider IDs.

---

# 9. Entity Identity

An entity should have a stable internal identity even if:

- its name changes,
- its external provider changes,
- its image changes,
- its club changes,
- its statistics change.

Example:

```text
Player ID
    ↓
same player
    ↓
different clubs
    ↓
different seasons
```

The player identity remains stable.

---

# 10. Core Domain Entities

The initial football domain should conceptually include:

```text
Player
Club
Country
Competition
Season
PlayerCareer
PlayerClubMembership
PlayerNationalTeamMembership
Position
```

These represent the football world.

---

# 11. Player

A Player represents a footballer as a persistent football identity.

Conceptual attributes:

```text
id
name
firstName
lastName
displayName
dateOfBirth
nationality
preferredFoot
height
image
status
createdAt
updatedAt
```

Not every field is mandatory.

The model should reflect data availability rather than inventing information.

---

# 12. Player Name Strategy

A player may have multiple representations of their name.

The system should distinguish between:

```text
Canonical Name
Display Name
First Name
Last Name
```

This is particularly important for:

- search,
- localization,
- player cards,
- game clues,
- historical records.

---

# 13. Player Position

Position should not simply be stored as an arbitrary string.

Prefer a controlled domain representation.

Conceptually:

```text
Position
├── Goalkeeper
├── Defender
├── Midfielder
└── Forward
```

More detailed positions may later exist:

```text
GK
CB
LB
RB
DM
CM
AM
LW
RW
ST
```

The exact taxonomy should be finalized as part of football-domain implementation.

---

# 14. Player Position History

A player may play multiple positions.

Therefore:

```text
Player
    ↓
Position
```

should not necessarily be a single permanent field.

The system may support:

```text
PlayerPosition
```

with contextual information.

This is important for:

- lineup games,
- squad building,
- player search,
- tactical analysis.

---

# 15. Club

A Club represents a football club.

Conceptual attributes:

```text
id
name
shortName
countryId
logoUrl
foundedYear
stadium
status
createdAt
updatedAt
```

The exact fields may evolve.

---

# 16. National Teams

National teams should be modeled explicitly.

A country and a national team are related concepts but should not automatically be treated as identical.

Conceptually:

```text
Country
    ↓
National Team
```

This distinction provides flexibility for future football-domain modeling.

---

# 17. Country

A Country represents a geographical/national football identity.

Potential attributes:

```text
id
name
code
flagUrl
```

Country data should use stable codes where appropriate.

---

# 18. Competition

A Competition represents a football competition.

Examples:

```text
Premier League
La Liga
Serie A
Bundesliga
Champions League
World Cup
```

Competition identity should be independent of a specific season.

---

# 19. Season

A Season represents a specific edition of a competition or football year.

Conceptually:

```text
Competition
    ↓
Season
```

Example:

```text
Premier League
    ↓
2025/26
```

This allows historical data to remain queryable.

---

# 20. Player Career

A player's career should be modeled as historical relationships rather than a single current club field.

Example:

```text
Player
  ↓
PlayerClubMembership
  ↓
Club
```

Possible attributes:

```text
playerId
clubId
startDate
endDate
seasonId
shirtNumber
status
```

The exact structure depends on data availability.

---

# 21. Current Club

A player's current club may be derived from career/membership data where possible.

A separate denormalized `currentClubId` may be introduced later if justified by performance requirements.

Do not duplicate mutable relationships without a reason.

---

# 22. National Team Career

National team history should be represented separately from club career.

Conceptually:

```text
Player
   ↓
PlayerNationalTeamMembership
   ↓
NationalTeam
   ↓
Country
```

This is particularly important for games involving:

- nationality,
- international appearances,
- World Cup history,
- country/team combinations.

---

# 23. Football Data Model

The conceptual relationship is:

```text
Country
   │
   ├── Clubs
   │
   └── National Team
          │
          └── Players

Competition
   │
   └── Seasons
          │
          └── Matches / Statistics

Player
   │
   ├── Club Career
   ├── National Career
   ├── Positions
   └── Statistics
```

---

# 24. Statistics

Statistics should be treated as contextual data.

A statistic without context is often meaningless.

For example:

```text
Goals = 15
```

does not tell us:

```text
15 goals in which season?
15 goals in which competition?
15 goals for which club?
15 goals in how many appearances?
```

Therefore statistics should be associated with appropriate dimensions.

---

# 25. Statistical Context

A statistical record may conceptually include:

```text
Player
Season
Competition
Club
Appearances
Goals
Assists
Minutes
Cards
...
```

The exact statistics depend on the chosen data provider.

---

# 26. Market Value

Market value should be treated as time-dependent data.

Do not assume:

```text
Player.marketValue
```

is permanently correct.

Prefer a historical concept where data is available:

```text
PlayerMarketValue
```

Conceptually:

```text
Player
   ↓
Market Value History
   ↓
Date
   ↓
Value
```

This enables historical games and comparisons later.

---

# 27. Images

Images should generally be represented through URLs or external asset references rather than storing large binary image files directly in relational tables.

Potential image concepts:

```text
PlayerImage
ClubLogo
CountryFlag
CompetitionLogo
```

The implementation should support future image provider changes.

---

# 28. Data Freshness

External football data may change.

Examples:

- player club,
- market value,
- squad membership,
- player status,
- competition information.

Imported records should therefore have metadata such as:

```text
createdAt
updatedAt
lastSyncedAt
```

where appropriate.

---

# 29. Synchronization

External data synchronization should be treated as a separate process.

Conceptually:

```text
Provider
   ↓
Fetch
   ↓
Validate
   ↓
Normalize
   ↓
Match Existing Entity
   ↓
Upsert
   ↓
Record Synchronization
```

The application should not blindly overwrite data.

---

# 30. Data Validation

External data must be validated before entering the domain model.

Pipeline:

```text
External Response
       ↓
Schema Validation
       ↓
Normalization
       ↓
Domain Validation
       ↓
Database
```

Invalid provider data must not silently corrupt internal data.

---

# 31. Upsert Strategy

Synchronization may require upsert behavior.

However, upsert must be based on stable identity.

Do not use display names as the sole identity.

Bad:

```text
WHERE player.name = "John Smith"
```

Preferred:

```text
provider + externalId
```

or a validated internal identity mapping.

---

# 32. Duplicate Prevention

The database should enforce uniqueness wherever domain rules require it.

Examples:

```text
Player external identity
Club external identity
Country code
Competition identity
Season identity
User email
```

Application-level checks alone are insufficient for critical uniqueness constraints.

---

# 33. Referential Integrity

Foreign key relationships should be used where appropriate.

The database should help prevent invalid states.

For example:

```text
PlayerClubMembership.playerId
```

must reference a valid player.

---

# 34. Deletion Strategy

Football data should rarely be physically deleted.

Historical records are valuable.

Prefer:

```text
status
isActive
deletedAt
```

where appropriate.

However, soft deletion should not be applied blindly to every table.

Use it when business requirements justify it.

---

# 35. User Domain

The user domain is separate from the football data domain.

Conceptually:

```text
User
├── Profile
├── Preferences
├── Game Sessions
├── Scores
├── Achievements
├── Collections
├── Squads
└── Social Activity
```

---

# 36. User Identity

The authentication provider may own authentication credentials.

FootballMiniverse should maintain its own application-level user identity.

Conceptually:

```text
Authentication Provider
        ↓
User Identity
        ↓
FootballMiniverse User
```

This keeps authentication concerns separate from application data.

---

# 37. User Profile

A profile may contain:

```text
userId
username
displayName
avatar
bio
createdAt
updatedAt
```

The exact profile model will evolve.

---

# 38. User Preferences

Preferences should be stored separately where appropriate.

Examples:

```text
language
theme
notifications
game preferences
privacy preferences
```

Do not store arbitrary JSON for every possible setting without justification.

---

# 39. Game Domain

Games are first-class domain entities.

Conceptually:

```text
Game
   ↓
Game Mode
   ↓
Game Session
   ↓
Attempts
   ↓
Result
```

---

# 40. Game

A Game represents a FootballMiniverse game.

Examples:

```text
Football Tic-Tac-Toe
Guess the Player
Career Path
Lineup Guess
Football Wordle
Pack Opening
```

Potential attributes:

```text
id
slug
name
description
status
createdAt
updatedAt
```

---

# 41. Game Slug

Games should have stable slugs.

Example:

```text
football-tic-tac-toe
guess-the-player
career-path
lineup-guess
football-wordle
pack-opening
```

Slugs may be used for routing and public sharing.

---

# 42. Game Modes

A game may support multiple modes.

Examples:

```text
Single Player
Local Multiplayer
Timed
Untimed
Daily
Challenge
Ranked
```

Do not create a completely separate game entity for every mode.

Prefer:

```text
Game
  ↓
Game Mode
```

where appropriate.

---

# 43. Game Session

A Game Session represents one actual play session.

Conceptually:

```text
User
   ↓
Game Session
   ↓
Game
   ↓
Mode
```

A session may contain:

```text
startedAt
completedAt
status
score
duration
result
```

---

# 44. Anonymous Sessions

Some games may support play without authentication.

Therefore the architecture should not assume that every game session belongs to a registered user.

Conceptually:

```text
GameSession
├── userId (nullable where appropriate)
└── anonymousSessionId
```

The exact anonymous identity strategy will be defined later.

---

# 45. Game Attempts

Games requiring multiple attempts may have an attempt concept.

Examples:

```text
Wordle
Guess the Player
Lineup Guess
```

Conceptually:

```text
Game Session
    ↓
Attempts
```

The database should only persist attempt-level data when it provides product value.

Do not store every transient client interaction unnecessarily.

---

# 46. Game Results

Results should capture meaningful outcomes.

Examples:

```text
Score
Correct Answers
Wrong Answers
Duration
Difficulty
Completion Status
```

The exact result model may differ by game.

---

# 47. Game-Specific Data

Not every game should force all data into one universal table.

For example:

```text
FootballWordleSession
```

may require different information from:

```text
PackOpeningSession
```

The architecture should allow game-specific state without destroying the core model.

---

# 48. JSON Usage

Structured JSON data may be used when:

- the shape is inherently game-specific,
- the data does not require relational querying,
- the data is versioned,
- or schema flexibility is genuinely valuable.

JSON must not become a substitute for proper relational modeling.

---

# 49. Database Normalization

The default approach should favor normalized relational data.

Avoid storing duplicated entities.

Bad:

```text
Squad
    player1Name
    player1Club
    player1Country
    player2Name
    player2Club
    ...
```

Preferred:

```text
Squad
   ↓
SquadPlayer
   ↓
Player
```

---

# 50. Controlled Denormalization

Denormalization may be introduced when justified by:

- performance,
- read-heavy workloads,
- caching,
- analytics,
- search.

Denormalized data must have a clear source of truth.

---

# 51. Squad Builder

Squads are a major FootballMiniverse feature.

Conceptually:

```text
User
   ↓
Squad
   ↓
SquadPlayer
   ↓
Player
```

A squad may also contain:

```text
Club
Formation
Name
Visibility
CreatedAt
UpdatedAt
```

---

# 52. Squad Positions

Squad positions should be modeled explicitly.

Example:

```text
SquadPlayer
├── playerId
├── position
├── role
├── order
└── isStarter
```

The final model must support:

- starting XI,
- substitutes,
- formations,
- player movement.

---

# 53. Dream Transfers

Transfer planning should not modify the actual player's club relationship.

Instead:

```text
Squad
   ↓
SquadTransferPlan
   ↓
Player
```

This keeps fantasy squad planning separate from real-world football data.

---

# 54. Squad Visibility

Saved squads may eventually support:

```text
Private
Unlisted
Public
```

This should be modeled explicitly rather than inferred from URLs.

---

# 55. Shared Squads

Public squads should have stable shareable identifiers.

Example:

```text
footballminiverse.com/squad/<shareId>
```

The exact routing implementation is separate from the database model.

---

# 56. Collection System

The collection system may contain:

```text
Collection
CollectionItem
UserCollection
```

Potential future collectible types:

```text
Players
Cards
Badges
Achievements
Packs
Special Editions
```

---

# 57. Pack Opening

Pack opening is a game/economy system and must be modeled carefully.

Conceptually:

```text
Pack
   ↓
PackDefinition
   ↓
PackOpening
   ↓
Reward
```

A user may own collectible results from a pack.

---

# 58. Pack Determinism and Fairness

If packs provide randomized rewards, the system must distinguish:

```text
Pack Definition
```

from:

```text
Pack Opening Result
```

The result must be persisted once generated.

The client must never be the authority for determining rewards.

---

# 59. Randomness

Randomized game outcomes with meaningful rewards must be generated server-side.

The client may request:

```text
Open Pack
```

The server determines:

```text
Reward
```

The client displays the result.

---

# 60. Economy Boundary

If FootballMiniverse introduces:

- points,
- coins,
- tokens,
- rewards,
- collectible items,

these should be treated as explicit domain concepts.

Do not implement an economy as scattered integer fields across unrelated tables.

---

# 61. Achievements

Achievements may be modeled as:

```text
Achievement
   ↓
UserAchievement
```

Example:

```text
Achievement
├── First Win
├── 100 Games
├── Perfect Score
├── Squad Builder
└── Pack Collector
```

---

# 62. Daily Challenges

Daily challenges should be represented as dated instances rather than simply a static game flag.

Conceptually:

```text
ChallengeDefinition
       ↓
DailyChallenge
       ↓
UserChallengeAttempt
```

This allows historical results to remain queryable.

---

# 63. Leaderboards

Leaderboards may eventually support:

```text
Global
Friends
Daily
Weekly
Monthly
Game-specific
```

Leaderboard architecture should be designed around query patterns.

Do not assume every leaderboard must be computed from scratch on every page load.

---

# 64. Leaderboard Source of Truth

Scores and game results remain the authoritative records.

Leaderboards may use:

- database queries,
- materialized views,
- cached rankings,
- specialized ranking systems,

depending on scale.

The leaderboard representation must not become the only copy of a user's score.

---

# 65. Social Domain

Future social functionality may include:

```text
Following
Likes
Comments
Shared Squads
Shared Results
Challenges
Profiles
```

Social data should remain separate from core football entities.

---

# 66. Public Content

Any user-generated public content must have explicit visibility rules.

Conceptually:

```text
PRIVATE
UNLISTED
PUBLIC
```

Do not rely solely on frontend hiding.

Authorization must be enforced server-side.

---

# 67. Auditability

Important user-affecting operations should be traceable where appropriate.

Examples:

```text
Pack Reward
Achievement Unlock
Score Submission
Squad Publication
Account Changes
```

The level of auditability should match the risk of the operation.

---

# 68. Timestamps

Persistent entities should generally include appropriate timestamps.

Common fields:

```text
createdAt
updatedAt
```

Historical records may additionally require:

```text
startedAt
endedAt
effectiveFrom
effectiveTo
publishedAt
```

Use timestamps according to domain meaning.

---

# 69. Time Handling

All persistent timestamps should use a consistent timezone strategy.

The system should store unambiguous timestamps.

User-facing formatting should occur at the presentation layer according to the user's locale/timezone.

---

# 70. IDs

Internal identifiers should be generated by the application/database according to the selected persistence strategy.

IDs should not expose sensitive sequential information unnecessarily.

Public identifiers may be different from internal identifiers when appropriate.

---

# 71. Slugs and Public IDs

Public URLs should preferably use stable, non-sensitive identifiers.

Examples:

```text
/games/guess-the-player
/players/<public-id>
/squads/<share-id>
```

Do not expose database implementation details unnecessarily.

---

# 72. Indexing Philosophy

Indexes should be created based on actual query patterns.

Common candidates may include:

```text
Player name search
Player external identity
Club country
Player club history
Game slug
Game session user
Game session game
Squad owner
Public squad lookup
Achievement user
Collection owner
```

Do not index every column automatically.

---

# 73. Search

Player search is expected to become one of the most important read operations.

The initial implementation should support efficient lookup of:

```text
Player Name
Display Name
Club
Country
Position
```

The final search implementation may evolve from database search to a dedicated search service if scale requires it.

---

# 74. Full-Text Search

Do not introduce a dedicated search engine before database-level search is demonstrably insufficient.

Potential evolution:

```text
Database Search
      ↓
Optimized Database Search
      ↓
Dedicated Search Infrastructure
```

This prevents premature infrastructure complexity.

---

# 75. Caching

Caching may be introduced for highly repeated, relatively stable football data.

Potential candidates:

```text
Popular Players
Club Information
Game Definitions
Daily Challenges
Leaderboards
```

Cache must never become the sole source of truth.

---

# 76. Cache Invalidation

Whenever cached data exists, its invalidation strategy must be explicit.

No undocumented permanent caching.

---

# 77. Transactions

Transactions should be used when multiple database operations must succeed or fail together.

Examples:

```text
Pack Opening
    ↓
Generate Reward
    ↓
Save Opening
    ↓
Add Collection Item
    ↓
Update Economy
```

These operations should not leave the database in a partially completed state.

---

# 78. Concurrency

The application must consider concurrent operations.

Examples:

```text
Two pack-opening requests
Two squad edits
Duplicate score submissions
Multiple achievement unlock requests
```

Important domain operations must be protected against race conditions.

---

# 79. Idempotency

Operations that may be retried should be designed for idempotency where appropriate.

For example:

```text
Submit Game Result
Unlock Achievement
Open Pack
```

should not accidentally execute twice because of:

- network retries,
- double clicks,
- client reconnects,
- server retries.

---

# 80. Security

Database credentials must never be exposed to the client.

Server-only database access must remain server-side.

Sensitive environment variables must never be shipped to browser bundles.

---

# 81. Authorization

Database access alone does not determine whether a user is allowed to perform an operation.

Authorization belongs to the application layer.

Examples:

```text
User A
   ↓
Can edit own squad

User B
   ↓
May view public squad

User B
   ↓
Cannot edit User A's private squad
```

---

# 82. Client Database Access

Client components must not directly access privileged database infrastructure.

Preferred:

```text
Client
  ↓
Server Action / Route Handler / Application Service
  ↓
Repository / Database
```

The exact Next.js mechanism may vary by feature.

---

# 83. Repository Boundary

Database implementation details should be isolated behind appropriate interfaces where abstraction provides value.

Example:

```text
PlayerRepository
```

may expose:

```text
findById()
search()
findByExternalIdentity()
```

The UI should not know how the player is stored.

---

# 84. Repository Anti-Pattern

Do not create repository abstractions purely because:

> "Clean Architecture says repositories."

An abstraction must provide value.

Avoid unnecessary layers such as:

```text
Controller
Service
Manager
Repository
Provider
Helper
Adapter
Factory
```

for a trivial query.

Complexity must be justified.

---

# 85. Migration Strategy

Database schema changes must be version-controlled.

Never rely on manually editing production databases.

Preferred process:

```text
Schema Change
      ↓
Migration
      ↓
Review
      ↓
Test
      ↓
Deploy
```

---

# 86. Seed Data

Development and test environments should support deterministic seed data where useful.

Examples:

```text
Test Players
Test Clubs
Test Games
Test Users
```

Production data must not be overwritten by development seed scripts.

---

# 87. Development Database

The development database should be disposable where possible.

Developers should be able to:

```text
Create
Reset
Migrate
Seed
```

without manually repairing schema state.

---

# 88. Test Database

Tests should not depend on production data.

Automated tests should use controlled fixtures or isolated test data.

---

# 89. Backup Strategy

Production data must have a backup strategy provided by the selected database infrastructure.

Backups should be:

- automatic where possible,
- monitored,
- tested for restoration.

A backup that has never been restored should not be considered fully reliable.

---

# 90. Observability

Important database operations should be observable through application logging and monitoring.

Monitor:

```text
Query latency
Error rate
Connection failures
Migration failures
Slow queries
Resource usage
```

Do not log sensitive user data unnecessarily.

---

# 91. Data Retention

Not all data needs to be stored forever.

Retention policies may eventually apply to:

```text
Anonymous sessions
Temporary game state
Logs
Expired challenges
Old caches
```

Retention must be defined according to product, legal and technical requirements.

---

# 92. GDPR / Privacy Considerations

The system should minimize collection of unnecessary personal data.

Store only what the product actually needs.

User data must have:

- clear purpose,
- appropriate access control,
- deletion/export considerations,
- retention rules.

Privacy requirements must be considered before introducing new user data.

---

# 93. Analytics

Analytics data should not automatically be mixed into core transactional tables.

Prefer a separate analytics/event architecture when product scale requires it.

For example:

```text
Transactional Database
        +
Analytics/Event Pipeline
```

This prevents analytical workloads from damaging gameplay performance.

---

# 94. Event Logging

Important domain events may eventually be represented as events.

Examples:

```text
GameCompleted
AchievementUnlocked
PackOpened
SquadPublished
ChallengeCompleted
```

Event architecture should only be introduced when justified by product requirements.

---

# 95. Event Sourcing

FootballMiniverse will NOT adopt full event sourcing by default.

Traditional relational persistence remains the default.

Event sourcing may be evaluated for specific high-value domains if future requirements justify it.

---

# 96. Database and AI Development

AI agents must not modify the schema casually.

Before creating or changing a table, the agent must determine:

1. What domain concept does it represent?
2. Why does it need persistence?
3. Who owns the data?
4. What are its relationships?
5. What is the source of truth?
6. What are the uniqueness rules?
7. What are the lifecycle rules?
8. What queries will be required?
9. Does an existing entity already represent this concept?
10. Is the new table actually necessary?

---

# 97. AI Database Anti-Patterns

AI agents must not:

- create duplicate player tables,
- store complete API responses as the primary domain model,
- put business data into arbitrary JSON fields,
- duplicate mutable football data unnecessarily,
- create tables for every UI component,
- create one table per game without domain justification,
- store secrets in the database schema,
- bypass migrations,
- access the database directly from client components,
- introduce a new database technology without an architectural decision,
- add indexes without understanding query patterns,
- use display names as primary identity,
- assume external provider IDs are internal IDs.

---

# 98. Conceptual Domain Map

The initial domain can be visualized as:

```text
                         ┌──────────────┐
                         │   Country    │
                         └──────┬───────┘
                                │
                  ┌─────────────┴─────────────┐
                  │                           │
           ┌──────▼──────┐             ┌──────▼──────┐
           │    Club     │             │National Team│
           └──────┬──────┘             └──────┬──────┘
                  │                           │
                  └─────────────┬─────────────┘
                                │
                         ┌──────▼──────┐
                         │   Player    │
                         └──────┬──────┘
                                │
                    ┌───────────┼───────────┐
                    │           │           │
              ┌─────▼─────┐ ┌──▼──────┐ ┌──▼─────────────┐
              │  Career   │ │Position │ │   Statistics   │
              └───────────┘ └─────────┘ └─────────────────┘


                         ┌──────────────┐
                         │     User     │
                         └──────┬───────┘
                                │
          ┌────────────┬────────┼─────────┬──────────────┐
          │            │        │         │              │
     ┌────▼────┐ ┌─────▼────┐ ┌▼────────┐ ┌▼──────────┐ ┌▼───────────┐
     │  Squad  │ │GameSession│ │Achievement│ │Collection │ │  Profile   │
     └────┬────┘ └─────┬────┘ └─────────┘ └───────────┘ └────────────┘
          │            │
     ┌────▼────┐ ┌─────▼────┐
     │SquadPlayer│ │   Game   │
     └──────────┘ └──────────┘
```

This is a conceptual model, not the final physical schema.

---

# 99. Initial Core Entity Set

The initial implementation should expect concepts approximately equivalent to:

```text
User
UserProfile
UserPreference

Player
Position
Club
Country
NationalTeam
Competition
Season

PlayerClubMembership
PlayerNationalTeamMembership
PlayerPosition
PlayerStatistic
PlayerMarketValue
ExternalIdentity

Game
GameMode
GameSession
GameAttempt
GameResult

Squad
SquadPlayer
SquadTransferPlan

Achievement
UserAchievement

Collection
CollectionItem
UserCollection

PackDefinition
PackOpening
PackReward

ChallengeDefinition
DailyChallenge
UserChallengeAttempt
```

Not all entities need to exist on day one.

---

# 100. Evolution Strategy

The database should evolve incrementally.

Expected progression:

```text
Phase 1
Core Football Data
        ↓
Phase 2
Games + Sessions
        ↓
Phase 3
Users + Squads
        ↓
Phase 4
Achievements + Collections
        ↓
Phase 5
Packs + Economy
        ↓
Phase 6
Challenges + Leaderboards
        ↓
Phase 7
Social Features
        ↓
Phase 8
Scale Optimization
```

Do not build Phase 8 infrastructure during Phase 1.

---

# 101. Database Simplicity Rule

The initial database should be the simplest system capable of supporting the actual product.

Avoid premature:

- microservices,
- event sourcing,
- distributed databases,
- dedicated search clusters,
- complex caching layers,
- multiple database engines.

The architecture should be capable of evolving without requiring these systems immediately.

---

# 102. Migration and Compatibility

When changing the schema:

```text
Existing Data
      ↓
Migration
      ↓
New Schema
      ↓
Application Compatibility
```

Data migration must be considered before schema deletion or destructive changes.

---

# 103. Breaking Changes

Destructive schema changes require explicit consideration.

Examples:

```text
Removing a column
Renaming a core entity
Changing identifier semantics
Deleting historical records
```

Such changes should normally be documented through an Architecture Decision Record when their impact is significant.

---

# 104. Database Performance Principle

Optimize based on evidence.

Preferred process:

```text
Build
  ↓
Measure
  ↓
Identify Bottleneck
  ↓
Optimize
  ↓
Measure Again
```

Do not optimize hypothetical bottlenecks before they exist.

---

# 105. Database Quality Checklist

Before approving a database change:

### Domain

- Does the entity represent a real domain concept?
- Is ownership clear?
- Is the source of truth clear?

### Relationships

- Are relationships explicit?
- Are foreign keys appropriate?
- Are many-to-many relationships modeled correctly?

### Integrity

- Are uniqueness constraints defined?
- Are invalid states prevented?

### Performance

- What are the expected queries?
- Are indexes justified?

### Security

- Can unauthorized users access this data?
- Are secrets excluded?

### Evolution

- Can the model accommodate future requirements?
- Does the change unnecessarily couple the system to an external provider?

### Migration

- Is the schema change version-controlled?
- Is existing data preserved?

---

# 106. Non-Negotiable Rules

- FootballMiniverse owns its internal domain model.
- External API schemas are never the primary domain model.
- Internal IDs must be independent from provider IDs.
- Relational modeling is the default.
- JSON is used intentionally, not as a substitute for schema design.
- Historical football relationships must remain queryable where valuable.
- User data and football data remain conceptually separated.
- Client components must not access privileged database infrastructure.
- Schema changes must use version-controlled migrations.
- Critical uniqueness and integrity rules must be enforced by the database where appropriate.
- Meaningful multi-step operations must consider transactions.
- Retryable operations must consider idempotency.
- Randomized rewards must be determined server-side.
- Scores remain authoritative; leaderboards are derived representations.
- Caches are never the sole source of truth.
- Analytics must not unnecessarily burden transactional workloads.
- Database complexity must be justified by actual requirements.
- AI agents must not create or modify database structures casually.

---

# Closing Principle

> **The database should model the football universe, not the API that happens to provide it.**

FootballMiniverse may change:

- football data providers,
- hosting infrastructure,
- database vendors,
- search technologies,
- caching strategies,
- authentication providers,
- game implementations.

The domain should remain stable.

The ultimate goal is:

```text
External Data
      ↓
Normalized Football World
      ↓
Game Systems
      ↓
User Experiences
```

The database is not merely where FootballMiniverse stores information.

It is the persistent representation of the football universe that powers the games built on top of it.