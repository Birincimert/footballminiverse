# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Data Provider Architecture

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Data Provider Architecture |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines how FootballMiniverse communicates with external football data providers.

The platform will rely on external football data for information such as:

- Players
- Clubs
- National Teams
- Countries
- Competitions
- Seasons
- Squads
- Career History
- Transfers
- Statistics
- Market Values
- Player Images
- Club Logos

However, no game or core business logic may become directly dependent on a specific external provider.

---

# 2. Core Principle

> **External providers supply football data. FootballMiniverse owns the internal representation of that data.**

The architectural direction is:

```text
External Provider
        ↓
Provider Adapter
        ↓
Normalization
        ↓
Football Domain
        ↓
Application Services
        ↓
Games / UI
```

Never:

```text
Game
  ↓
External API
```

---

# 3. Provider Independence

The system must be designed so that the football data provider can be replaced without rewriting the games.

For example:

```text
Today:

Football API A
      ↓
FootballMiniverse
```

Later:

```text
Football API B
      ↓
FootballMiniverse
```

The following should remain unchanged:

```text
Game Rules
Game Engine
Game UI
Game Sessions
Scoring
Player Eligibility
Puzzle Logic
```

---

# 4. Provider Abstraction

The application should communicate with providers through internal abstractions.

Conceptually:

```text
                    Football Domain
                           ▲
                           │
                 Provider Abstraction
                           ▲
                           │
                 Provider Adapter
                           ▲
                           │
                    External API
```

The abstraction defines what FootballMiniverse needs.

The provider adapter defines how a specific provider supplies it.

---

# 5. Provider Interface

Provider interfaces should describe business requirements rather than external API endpoints.

Bad:

```text
getApiFootballEndpoint()
getApiFootballPlayerResponse()
```

Preferred:

```text
getPlayer()
getPlayers()
getClub()
getSquad()
getCareer()
getCompetition()
getSeason()
```

The interface should speak FootballMiniverse's language.

---

# 6. Provider DTO Isolation

External API response models must never leak into the domain.

Bad:

```text
Game
 ↓
ApiFootballPlayerDto
```

Correct:

```text
External API
 ↓
External DTO
 ↓
Mapper
 ↓
Football Domain Model
 ↓
Game
```

Provider-specific DTOs must remain inside the provider integration layer.

---

# 7. Provider Adapter

Each provider should have an isolated adapter.

Conceptually:

```text
providers/
├── provider-a/
│   ├── client
│   ├── dto
│   ├── mapper
│   └── adapter
│
└── provider-b/
    ├── client
    ├── dto
    ├── mapper
    └── adapter
```

The rest of the application must not depend on these internal provider details.

---

# 8. Provider Client

The provider client is responsible for communication with the external service.

Responsibilities:

```text
HTTP Requests
Authentication
API Keys
Headers
Rate Limits
Retries
Timeouts
Response Parsing
Provider Errors
```

It must not contain game rules.

---

# 9. Provider Mapper

The mapper converts provider-specific data into FootballMiniverse domain concepts.

Example:

```text
ProviderPlayerDto
        ↓
PlayerMapper
        ↓
Player
```

The mapper is responsible for:

```text
Field Mapping
Position Normalization
Country Mapping
Identity Mapping
Value Conversion
Provider-Specific Interpretation
```

---

# 10. Domain Independence

The Football Domain must never import provider-specific modules.

Bad:

```text
FootballPlayer
    ↓
imports ProviderA
```

Correct:

```text
ProviderA
    ↓
maps into
    ↓
Football Domain
```

Dependency direction must point toward the domain.

---

# 11. Dependency Direction

The preferred dependency direction is:

```text
                    Domain
                      ▲
                      │
                 Application
                      ▲
                      │
               Infrastructure
                      ▲
                      │
              External Providers
```

The exact physical folder implementation may vary, but dependency direction must remain consistent.

---

# 12. Provider Configuration

Provider configuration must never be hard-coded.

Examples:

```text
API Key
Base URL
Timeout
Rate Limit
Environment
```

must be managed through environment configuration.

Secrets must never be committed to source control.

---

# 13. Environment Variables

Provider credentials should follow the project's environment configuration strategy.

Example:

```text
FOOTBALL_API_KEY=
FOOTBALL_API_BASE_URL=
```

Actual provider-specific variable names may change.

The important rule is:

> **Secrets belong to environment configuration, never source code.**

---

# 14. Local Development

Local development must support a safe provider configuration.

Developers should be able to run:

```text
Development
Testing
Production
```

with independent configuration.

Production credentials must never be required for ordinary local development when a mock or development dataset is sufficient.

---

# 15. Mock Provider

The architecture should support a mock football provider.

Conceptually:

```text
IFootballDataProvider
       │
       ├── RealFootballProvider
       │
       └── MockFootballProvider
```

This is important for:

```text
Unit Tests
Game Development
UI Development
Offline Development
Deterministic Testing
```

---

# 16. Deterministic Test Data

Tests should not depend on live external APIs.

Bad:

```text
Test
 ↓
Real API
 ↓
Network
 ↓
Random / Changing Data
```

Preferred:

```text
Test
 ↓
Mock Provider
 ↓
Deterministic Dataset
```

This guarantees reproducible tests.

---

# 17. Live API Usage

Live provider access should be reserved for situations where fresh data is genuinely required.

Examples:

```text
Current Squad
Current Transfers
Current Market Values
Current Player Club
```

Historical or stable information should not be repeatedly fetched from the provider.

---

# 18. Caching Strategy

Football data should be cached according to volatility.

Example:

| Data | Volatility | Cache Strategy |
|---|---|---|
| Country | Very Low | Long |
| Club Identity | Low | Long |
| Player Biography | Low | Long |
| Player Career | Low | Long |
| Historical Statistics | Low | Long |
| Current Squad | Medium | Short/Medium |
| Transfers | High | Short |
| Market Value | High | Short/Medium |
| Live Match Data | Very High | Minimal |

Exact TTL values will be determined during implementation.

---

# 19. Cache-aside Strategy

The initial caching strategy should generally follow:

```text
Application
    ↓
Check Cache
    ↓
Found?
 ┌──┴──┐
Yes   No
 │     │
 ▼     ▼
Data  Provider
        ↓
      Cache
        ↓
       Data
```

Games must not need to know whether data came from cache or provider.

---

# 20. Cache Key Strategy

Cache keys must be deterministic.

Conceptually:

```text
football:player:{playerId}
football:club:{clubId}
football:squad:{clubId}:{seasonId}
football:career:{playerId}
football:competition:{competitionId}
```

Exact implementation may evolve.

Cache keys must not expose provider-specific assumptions unnecessarily.

---

# 21. Cache Invalidation

Cache invalidation must be explicit where stale data could affect correctness.

Potential triggers:

```text
Transfer Update
Squad Update
Market Value Update
Provider Synchronization
Manual Refresh
Scheduled Refresh
```

---

# 22. Rate Limiting

External providers may impose request limits.

The application must protect itself from unnecessary requests.

Avoid:

```text
100 game components
    ↓
100 API requests
```

Prefer:

```text
Game Request
    ↓
Application Service
    ↓
Cached / Batched Football Data
```

---

# 23. Request Deduplication

When multiple parts of the application request the same resource simultaneously, the system should avoid unnecessary duplicate provider calls where practical.

Example:

```text
Component A ─┐
Component B ─┼──→ Same Player Request
Component C ─┘
```

should ideally resolve through shared application-level data access.

---

# 24. Batching

When the provider supports batching, related requests should be grouped when this improves efficiency.

Example:

```text
100 Player IDs
      ↓
Batch Request
      ↓
Provider
```

rather than:

```text
100 individual requests
```

However, batching must not compromise readability or provider reliability.

---

# 25. Retry Policy

Transient provider failures may be retried.

Examples:

```text
Timeout
Temporary Network Error
Temporary 5xx Error
```

Retries must use bounded attempts and appropriate backoff.

Do not retry indefinitely.

---

# 26. Non-Retryable Errors

The system should not blindly retry:

```text
Invalid API Key
Unauthorized Request
Invalid Parameters
Unsupported Endpoint
Permanent 4xx Errors
```

These should fail clearly.

---

# 27. Timeout Policy

External requests must have explicit timeouts.

The application must never wait indefinitely for a football provider.

Timeouts should be configured according to the request type.

---

# 28. Provider Failure

A provider outage must not cause uncontrolled application failure.

The system should distinguish between:

```text
Provider unavailable
Data unavailable
Data not found
Invalid request
Rate limited
Authentication failure
```

These conditions must not be treated as identical.

---

# 29. Fallback Strategy

Fallbacks may be used where appropriate.

Possible strategy:

```text
Primary Provider
      ↓
Failure
      ↓
Cached Data
      ↓
Optional Secondary Provider
```

Fallback behavior must depend on data freshness requirements.

A stale squad may be acceptable in some contexts.

A stale live match score is not.

---

# 30. Provider Health

Provider health should be observable.

Potential metrics:

```text
Request Count
Success Rate
Failure Rate
Latency
Timeout Count
Rate Limit Count
Cache Hit Rate
```

These metrics become increasingly important as the platform grows.

---

# 31. Observability

Provider operations should produce structured logs.

Useful information includes:

```text
Provider
Operation
Duration
Success / Failure
Error Category
Cache Hit / Miss
Request Correlation ID
```

Sensitive credentials must never be logged.

---

# 32. Error Abstraction

Provider-specific errors should be translated into internal error categories.

For example:

```text
ProviderRateLimited
ProviderUnavailable
ProviderUnauthorized
ProviderTimeout
ProviderInvalidResponse
FootballDataNotFound
```

The application should not depend on raw provider exception types.

---

# 33. Data Validation

External data must be considered untrusted input.

Before entering the domain:

```text
Provider Response
      ↓
Schema Validation
      ↓
Domain Validation
      ↓
Normalization
      ↓
Football Domain
```

Malformed provider data must not silently corrupt internal state.

---

# 34. Missing Data

The provider may return incomplete data.

The system must preserve the distinction between:

```text
Known
Unknown
Not Available
Not Applicable
```

Never invent missing football information.

---

# 35. Data Provenance

Football data should retain source information where useful.

Conceptually:

```text
Source
Provider
External ID
Retrieved At
```

This supports:

```text
Debugging
Synchronization
Auditing
Provider Migration
Data Quality
```

---

# 36. External IDs

External provider IDs must be stored separately from internal domain IDs.

Example:

```text
Player
├── Internal PlayerId
└── External Identifiers
      ├── Provider A → 123
      └── Provider B → 987
```

This is essential for multi-provider architecture.

---

# 37. Identity Mapping

If multiple providers are introduced, the platform may need to determine whether:

```text
Provider A Player 123
```

and:

```text
Provider B Player 987
```

represent the same real-world player.

Identity matching must be explicit and controlled.

Never rely solely on names.

---

# 38. Provider-Specific Features

A provider may offer information unavailable elsewhere.

For example:

```text
Provider A → Market Values
Provider B → Detailed Statistics
Provider C → Player Images
```

Provider-specific capabilities may be exposed through specialized interfaces.

However, they must not contaminate the core domain with provider-specific terminology.

---

# 39. Capability-Based Providers

If providers have different capabilities, the architecture may expose capability interfaces.

Conceptually:

```text
IFootballDataProvider
        │
        ├── IPlayerProvider
        ├── ISquadProvider
        ├── ICareerProvider
        ├── ITransferProvider
        └── IStatisticsProvider
```

Only introduce separate interfaces when the product genuinely needs capability-level composition.

Avoid premature abstraction.

---

# 40. Provider Selection

The application may eventually support provider selection based on:

```text
Data Type
Availability
Cost
Reliability
Freshness
Region
Rate Limits
```

For the initial release, one primary provider is sufficient.

The architecture must simply avoid making that provider irreplaceable.

---

# 41. Provider Licensing

Before integrating any football data provider, the project must verify:

```text
API Terms
Commercial Usage
Caching Rights
Redistribution Rights
Image Licensing
Attribution Requirements
Rate Limits
Storage Restrictions
User-Facing Display Rules
```

A technically accessible API is not automatically legally suitable for the product.

---

# 42. Provider Selection Criteria

The first provider should be evaluated using:

```text
Player Coverage
Club Coverage
Historical Data
Current Data
Squad Data
Career Data
Transfer Data
Statistics
Market Values
Images
Reliability
Pricing
Free Tier
Rate Limits
Licensing
Documentation
```

No provider should be selected solely because it has a free endpoint.

---

# 43. Provider Replacement

Replacing a provider should conceptually require:

```text
Add New Provider Adapter
        ↓
Implement Provider Interface
        ↓
Map Data
        ↓
Validate
        ↓
Run Tests
        ↓
Switch Configuration
```

It should NOT require rewriting:

```text
Games
Game Rules
UI
Game Engine
Domain Entities
Scoring
```

---

# 44. Provider Migration

If provider replacement becomes necessary, migration should happen in stages:

```text
Current Provider
       ↓
New Provider Adapter
       ↓
Parallel Validation
       ↓
Data Comparison
       ↓
Controlled Switch
       ↓
Old Provider Removal
```

Never replace a production provider blindly.

---

# 45. Data Comparison

When migrating providers, important football records should be compared.

Examples:

```text
Player Identity
Club Identity
Nationality
Career History
Squads
Statistics
Market Values
```

Differences must be understood before migration.

---

# 46. API Cost Awareness

Every provider request has a potential cost.

Even a free API may have:

```text
Daily Limits
Monthly Limits
Rate Limits
Request Quotas
```

The architecture must therefore optimize requests from the beginning.

---

# 47. API Is Not the Database

The external football API must not be treated as the application's database.

Bad:

```text
Every page load
    ↓
External API
```

Preferred:

```text
External Provider
      ↓
Data Layer
      ↓
Cache / Database
      ↓
Application
```

---

# 48. Persistence Strategy

The project may store normalized football data locally when justified.

Potential candidates:

```text
Players
Clubs
Countries
Competitions
Historical Career
Historical Statistics
```

The decision between:

```text
Provider → Cache
```

and:

```text
Provider → Database
```

depends on:

```text
Volume
Freshness
Licensing
Cost
Query Complexity
Game Requirements
```

---

# 49. Source of Truth

The architecture distinguishes between:

```text
External Source of Truth
```

and:

```text
FootballMiniverse Application State
```

The provider may be authoritative for football facts.

FootballMiniverse is authoritative for:

```text
Game State
User Data
Game Results
Achievements
Collections
Progress
```

These responsibilities must not be confused.

---

# 50. Game Data Snapshots

When a game begins, important football data may be captured into a game session snapshot.

Example:

```text
Game Start
    ↓
Resolve Football Data
    ↓
Create Snapshot
    ↓
Game Session
```

This prevents a changing external API from modifying an active puzzle.

---

# 51. Puzzle Reproducibility

Generated games should be reproducible where appropriate.

A puzzle may be defined by:

```text
Seed
Target Player
Target Clubs
Target Countries
Season
Difficulty
```

This allows:

```text
Daily Challenges
Replay
Sharing
Testing
Debugging
```

---

# 52. Daily Challenges

Future daily games may use a controlled football data snapshot.

Example:

```text
Daily Challenge
      ↓
Target Seed
      ↓
Football Data Snapshot
      ↓
Identical Puzzle
```

Two users should receive the same challenge when intended.

---

# 53. Sharing

FootballMiniverse will eventually support sharing game results.

Shared results must not expose unnecessary provider implementation details.

Users should share:

```text
Game
Result
Score
Difficulty
Challenge Identifier
```

rather than raw API responses.

---

# 54. Security

Provider credentials are sensitive.

Never:

```text
Commit API Keys
Expose Server Secrets to Client
Log API Keys
Embed Private Credentials in Public Code
```

Client-side access is only permitted when the provider explicitly supports safe public usage.

---

# 55. Server vs Client

Provider requests should generally be performed server-side when credentials or provider restrictions require it.

Preferred:

```text
Browser
   ↓
FootballMiniverse Server
   ↓
Provider
```

Avoid:

```text
Browser
   ↓
Private Provider API
```

when this would expose credentials.

---

# 56. Frontend Independence

React components should consume application-level football data.

Bad:

```text
React Component
   ↓
Provider API DTO
```

Preferred:

```text
React Component
   ↓
Application Data
   ↓
Football Domain
```

---

# 57. No Provider Logic in UI

The UI must never contain logic such as:

```text
if providerPosition === "ST"
```

or:

```text
if providerTeamType === 1
```

Provider-specific normalization belongs inside the provider integration layer.

---

# 58. No API Calls Inside Game Components

Game components must not directly perform arbitrary football API requests.

Bad:

```text
GameComponent
   ↓
fetch("external-api...")
```

Preferred:

```text
GameComponent
   ↓
Game Application Service
   ↓
Football Data Abstraction
```

---

# 59. API Response Stability

External APIs can change.

Provider adapters isolate:

```text
Endpoint Changes
Field Changes
Naming Changes
Response Structure Changes
Authentication Changes
```

from the rest of the platform.

---

# 60. Versioning

Provider API versions must be isolated where necessary.

Example:

```text
Provider A v1
Provider A v2
```

should not force the domain to understand provider version differences.

The adapter handles version-specific behavior.

---

# 61. Testing Strategy

Provider integration requires multiple testing levels.

### Unit Tests

Test:

```text
Mapping
Normalization
Validation
Provider Error Translation
```

### Integration Tests

Test:

```text
Real Provider Communication
```

when appropriate.

### Contract Tests

Verify:

```text
Provider Response
Expected Mapping
```

---

# 62. No Live Provider in Unit Tests

Unit tests must not depend on:

```text
Internet
API Availability
API Rate Limits
API Costs
Changing Football Data
```

Use deterministic mocks.

---

# 63. Provider Contract Tests

Where practical, maintain representative provider response fixtures.

Example:

```text
fixtures/
├── player.json
├── squad.json
├── career.json
└── transfer.json
```

These allow provider mappings to be tested consistently.

---

# 64. Fixture Maintenance

Fixtures must represent realistic provider responses without containing unnecessary sensitive information.

When provider contracts change, fixtures and mappings should be updated together.

---

# 65. Performance

Provider architecture must minimize:

```text
Network Requests
Payload Size
Repeated Queries
Cold Starts
Unnecessary Serialization
```

Performance optimizations must not compromise domain boundaries.

---

# 66. Resilience

FootballMiniverse should remain partially functional when football providers experience problems.

Possible degraded modes:

```text
Cached Data
Static Data
Mock Data in Development
Limited Game Availability
```

The correct fallback depends on the feature.

---

# 67. Provider Observability Dashboard

As the platform grows, the following should be observable:

```text
Provider Uptime
Average Latency
Error Rate
Rate Limit Usage
Cache Hit Rate
Requests per Game
Data Freshness
```

This helps determine whether the provider remains suitable.

---

# 68. Provider Abstraction Example

Conceptually:

```text
interface FootballDataProvider {
    getPlayer(id)
    searchPlayers(query)
    getClub(id)
    getClubSquad(clubId, season)
    getPlayerCareer(playerId)
    getCompetition(id)
    getSeason(id)
}
```

The exact TypeScript implementation belongs to the codebase, not this document.

---

# 69. Example Implementation Flow

A game requests:

```text
"Find players who played for Club X and are from Country Y."
```

The flow becomes:

```text
Game
 ↓
Application Service
 ↓
Football Domain Query
 ↓
Repository / Provider Abstraction
 ↓
Cache / Database / Provider
 ↓
Normalized Player Data
 ↓
Eligibility Logic
 ↓
Game Result
```

---

# 70. Provider Adapter Example

Conceptually:

```text
Provider A Response
        ↓
ProviderAPlayerDto
        ↓
ProviderAPlayerMapper
        ↓
FootballPlayer
        ↓
Application
```

The provider response never travels further than necessary.

---

# 71. AI Development Rules

AI agents must follow these rules when implementing provider-related functionality:

1. Never call an external football API directly from a UI component.
2. Never expose provider DTOs to game logic.
3. Never hard-code API credentials.
4. Never hard-code provider-specific IDs as domain IDs.
5. Never create duplicate provider clients.
6. Never bypass the provider abstraction.
7. Never assume missing data means zero.
8. Never make game rules provider-specific.
9. Never add a new provider dependency without architectural justification.
10. Always inspect existing abstractions before creating new ones.

---

# 72. AI Provider Change Rule

If an AI agent determines that a provider limitation prevents a feature:

It must NOT immediately rewrite the domain.

It must first report:

```text
Feature Requirement
        ↓
Provider Limitation
        ↓
Possible Alternatives
        ↓
Architectural Impact
```

Only after evaluating alternatives should the architecture be changed.

---

# 73. Provider Selection Is a Product Decision

Choosing a football provider is not merely a coding decision.

It affects:

```text
Game Availability
Data Quality
Operating Cost
User Experience
Licensing
Scalability
Future Features
```

Therefore provider selection must be evaluated against the FootballMiniverse roadmap.

---

# 74. Initial Provider Strategy

For the first release:

```text
One Primary Provider
        +
Provider Abstraction
        +
Mock Provider
        +
Caching
```

is sufficient.

Do not implement multiple real providers before the product requires them.

---

# 75. Avoid Premature Complexity

The initial implementation must NOT automatically include:

```text
Multiple Providers
Complex Provider Routing
Distributed Data Synchronization
Advanced Event Streaming
Multi-Region Data Replication
Machine Learning Entity Matching
```

unless actual requirements justify them.

Architecture should support future growth without implementing the future prematurely.

---

# 76. Evolution Strategy

The provider architecture should evolve in stages:

```text
Phase 1
One Provider
+
Abstraction
+
Cache

Phase 2
Persistent Football Dataset

Phase 3
Multiple Providers

Phase 4
Provider Fallback

Phase 5
Advanced Data Synchronization
```

Only implement the current phase.

---

# 77. Architectural North Star

The final desired architecture is:

```text
                     FOOTBALL WORLD
                           │
                           ▼
                 EXTERNAL PROVIDERS
                 ┌─────────┼─────────┐
                 │         │         │
              API A      API B    Future API
                 │         │         │
                 └─────────┼─────────┘
                           ▼
                  PROVIDER ADAPTERS
                           │
                           ▼
                     NORMALIZATION
                           │
                           ▼
                  FOOTBALL DOMAIN
                           │
                  ┌────────┴────────┐
                  │                 │
             APPLICATION        DATA LAYER
                  │                 │
                  └────────┬────────┘
                           ▼
                     GAME ENGINE
                           │
            ┌──────────────┼──────────────┐
            │              │              │
         TicTacToe      Wordle        Career Path
            │              │              │
            └──────────────┼──────────────┘
                           ▼
                          UI
                           │
                         USERS
```

---

# 78. Final Rules

The following rules are non-negotiable:

### Rule 1

> Games never depend directly on external football providers.

### Rule 2

> Provider DTOs never enter the Football Domain.

### Rule 3

> External IDs are not internal domain IDs.

### Rule 4

> API credentials never belong in source code.

### Rule 5

> Live API access is never required for unit tests.

### Rule 6

> Football data must be normalized before reaching application logic.

### Rule 7

> Provider failures must be translated into internal error categories.

### Rule 8

> Caching must reflect data freshness requirements.

### Rule 9

> Missing data must never be silently fabricated.

### Rule 10

> The architecture must allow the provider to be replaced without rewriting the games.

---

# 79. Final Principle

> **The provider is replaceable infrastructure. The Football Domain is the stable core.**

FootballMiniverse must never become:

```text
"An application built around API X."
```

It must remain:

```text
"An application built around football,
which currently obtains data from API X."
```

That distinction protects the project from:

- provider shutdowns,
- pricing changes,
- API breaking changes,
- data-quality problems,
- licensing changes,
- future provider migrations.

---

# 80. Architecture Completion

With this document, the initial architectural handbook is considered complete.

The project now has defined:

```text
Product Vision
Requirements
Application Architecture
Coding Standards
Folder Structure
UI System
Database Strategy
Game Engine
Football Domain
Data Provider Architecture
```

Further documentation should only be created when a real implementation requirement justifies it.

The next phase is implementation.

---

# 81. Transition to Development

After the handbook is completed:

```text
ARCHITECTURE
     ↓
PROJECT SETUP
     ↓
FOUNDATION
     ↓
FIRST VERTICAL SLICE
     ↓
FIRST GAME
     ↓
TESTING
     ↓
DEPLOYMENT
     ↓
ITERATION
```

The next objective is not to build every game.

The next objective is to build a small but production-quality vertical slice that proves the architecture works.

---

# 82. Development North Star

> **Build fast, but never build blindly.**

Every implementation should optimize for:

```text
Correctness
Maintainability
Developer Velocity
User Experience
Performance
Scalability
Simplicity
```

FootballMiniverse should be capable of growing from a single minigame into a complete football gaming platform without requiring an architectural rewrite.