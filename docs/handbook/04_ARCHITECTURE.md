# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Architecture

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | System Architecture |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the architectural structure of FootballMiniverse.

It establishes:

- application boundaries,
- module boundaries,
- dependency direction,
- domain boundaries,
- game architecture,
- data ownership,
- shared platform capabilities,
- integration boundaries,
- scalability strategy,
- and rules for architectural evolution.

This document is authoritative for application architecture.

Implementation decisions must conform to these boundaries unless an explicit architectural decision changes them.

---

# 2. Architectural Goals

FootballMiniverse architecture must optimize for:

1. Maintainability
2. Feature independence
3. Developer velocity
4. Testability
5. Type safety
6. Performance
7. Scalability
8. Security
9. AI-assisted development
10. Long-term evolution

The architecture must allow the platform to grow from a small initial application into a large football gaming ecosystem without requiring a complete rewrite.

---

# 3. Architectural Strategy

FootballMiniverse begins as a:

> **Modular Monolith**

It is not a microservice architecture.

The application will be deployed as a unified product while maintaining strong internal module boundaries.

Conceptually:

```text
                         FootballMiniverse
                                │
        ┌───────────────────────┼────────────────────────┐
        │                       │                        │
        ▼                       ▼                        ▼
    Platform                 Games                    Football
    Modules                  Modules                  Domain
        │                       │                        │
        │             ┌─────────┼─────────┐              │
        │             │         │         │              │
        ▼             ▼         ▼         ▼              ▼
      Users       Tic-Tac-Toe  Wordle   Career Path   Players
      Auth        Lineup       Guess    Pack Opening   Clubs
      Profiles    Guess        Player   Collections    Countries
      Progress
```

The important characteristic is not that everything is deployed together.

The important characteristic is:

> **Each module has a clear responsibility and controlled dependencies.**

---

# 4. Why Modular Monolith?

Microservices introduce significant operational complexity.

They require additional concerns such as:

- service discovery,
- distributed communication,
- deployment orchestration,
- observability,
- network failures,
- distributed transactions,
- independent infrastructure,
- service versioning.

FootballMiniverse does not initially have enough scale to justify this complexity.

A modular monolith provides:

- fast development,
- simpler deployment,
- simpler debugging,
- simpler local development,
- shared type safety,
- strong internal boundaries,
- lower infrastructure cost.

Therefore:

> **We earn the right to introduce distributed services through actual system requirements.**

We do not introduce microservices because they sound modern.

---

# 5. Architectural Layers

FootballMiniverse follows a layered architecture.

```text
┌───────────────────────────────────────────┐
│              Presentation                 │
│                                           │
│  Pages / Routes / Components / UI         │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│              Application                  │
│                                           │
│  Use Cases / Commands / Queries           │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│                Domain                     │
│                                           │
│  Entities / Rules / Value Objects         │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│             Infrastructure                │
│                                           │
│ DB / APIs / External Services             │
└───────────────────────────────────────────┘
```

The dependency direction is:

```text
Presentation
      ↓
Application
      ↓
Domain

Infrastructure
      ↓
implements
      ↓
Application / Domain contracts
```

The domain must remain independent of infrastructure.

---

# 6. Dependency Direction

Dependencies must point toward more stable business logic.

The following is prohibited:

```text
Domain → Database
Domain → Next.js
Domain → React
Domain → Supabase
Domain → Prisma
Domain → Browser APIs
```

The following is preferred:

```text
UI
 ↓
Application
 ↓
Domain

Infrastructure
 ↓
implements contracts
```

This separation protects the core game rules from framework-specific implementation details.

---

# 7. Domain Layer

The domain layer contains FootballMiniverse's actual business rules.

Examples:

- determining whether a player satisfies a game condition,
- calculating a game score,
- validating a lineup,
- determining a career-path answer,
- determining whether a pack can be opened,
- calculating collection progress,
- validating player eligibility.

The domain layer must not know how these rules are displayed.

---

# 8. Application Layer

The application layer coordinates use cases.

It answers:

> "What does the system need to do?"

Examples:

```text
StartGameSession
SubmitGameAnswer
CompleteGame
GetPlayerProfile
BuildSquad
SaveDreamSquad
OpenPack
ClaimAchievement
```

Application services coordinate domain rules and infrastructure through explicit boundaries.

They should not contain large amounts of UI logic.

---

# 9. Presentation Layer

The presentation layer is responsible for communicating with the user.

It includes:

- Next.js routes,
- pages,
- layouts,
- React components,
- client-side game interfaces,
- forms,
- loading states,
- error states,
- animations.

Presentation code should not contain core game rules.

For example, this is undesirable:

```text
React Component
    ↓
calculateCorrectAnswer()
    ↓
database query
    ↓
update score
```

Instead:

```text
React Component
    ↓
Application Use Case
    ↓
Domain Logic
    ↓
Infrastructure
```

---

# 10. Infrastructure Layer

Infrastructure contains implementation details.

Examples:

- Prisma
- PostgreSQL
- Supabase
- external football APIs,
- storage providers,
- authentication providers,
- email providers,
- analytics providers.

Infrastructure may change without requiring the domain to change.

---

# 11. Feature-Based Organization

The application must primarily be organized around features and domains rather than technical file types.

Avoid structures such as:

```text
components/
services/
utils/
hooks/
models/
```

as the only organizational strategy.

Large applications quickly turn these directories into dumping grounds.

Prefer:

```text
features/
    games/
    players/
    squads/
    collections/
    achievements/
    profiles/
```

Each feature owns its relevant logic.

---

# 12. High-Level Feature Modules

The initial platform is expected to contain modules such as:

```text
features/

games/
players/
clubs/
countries/
competitions/
careers/
squads/
collections/
packs/
achievements/
profiles/
social/
leaderboards/
daily-challenges/
```

Not every module must exist on day one.

Modules are introduced when actual product requirements justify them.

---

# 13. Platform vs Game Modules

FootballMiniverse consists of two major architectural categories.

## Platform Modules

These provide capabilities shared by many games.

Examples:

```text
Authentication
User Profiles
Progress
Achievements
Collections
Leaderboards
Sharing
Daily Challenges
Player Data
Club Data
Country Data
```

---

## Game Modules

These contain the rules and user experience for individual games.

Examples:

```text
Football Tic-Tac-Toe
Guess The Player
Career Path
Lineup Guess
Football Wordle
Pack Opening
```

A game must not directly modify another game's internal state.

Shared behavior belongs in platform or domain modules.

---

# 14. Game Module Contract

Every game should follow a predictable internal structure.

Conceptually:

```text
Game
│
├── domain/
│   ├── rules
│   ├── models
│   └── scoring
│
├── application/
│   ├── start-game
│   ├── submit-answer
│   └── complete-game
│
├── infrastructure/
│   └── persistence
│
└── presentation/
    ├── components
    ├── screens
    └── hooks
```

A game module may simplify this structure when the game is small.

Architecture must scale with complexity.

---

# 15. Game Engine Philosophy

FootballMiniverse games should share common platform capabilities without sharing unrelated game rules.

The platform may provide a common game-session model.

For example:

```text
GameSession

- sessionId
- userId
- gameId
- startedAt
- completedAt
- score
- status
- metadata
```

However, game-specific state belongs to the game.

Example:

```text
Football Tic-Tac-Toe
    → selected cells
    → valid players
    → board state

Wordle
    → target player
    → guesses
    → attempt count

Career Path
    → target player
    → career sequence
    → discovered clubs
```

The shared platform owns the session.

The game owns the rules.

---

# 16. Game Independence

Games should be independently developable.

Adding a new game should ideally require:

```text
1. Create game module
2. Implement game contract
3. Register game
4. Add route
5. Add metadata
6. Add tests
```

It should not require rewriting unrelated games.

---

# 17. Game Registration

The platform should eventually maintain a central game registry.

Conceptually:

```text
Game Registry

Game ID
Name
Description
Category
Route
Availability
Player Modes
Difficulty
Metadata
```

The registry provides a common way for the platform to discover available games.

It must not contain game-specific rules.

---

# 18. Game Modes

Games may support different modes.

Examples:

```text
Single Player
Local Multiplayer
Timed
Untimed
Daily
Challenge
Online Multiplayer
```

A game should explicitly declare which modes it supports.

The architecture must not assume that every game supports every mode.

---

# 19. Multiplayer Evolution

The initial platform may support local multiplayer.

Online multiplayer is a future capability.

The architecture should therefore avoid coupling game rules directly to browser-only assumptions.

A game should conceptually separate:

```text
Game Rules
        │
        ├── Local Session
        │
        └── Online Session
```

This allows future multiplayer infrastructure to be introduced without rewriting the core rules.

---

# 20. Deterministic Game Logic

Where practical, game rules should be deterministic.

Given the same:

```text
Game State
+
Player Action
```

the game engine should produce the same result.

This is important for:

- testing,
- debugging,
- replay systems,
- multiplayer,
- anti-cheat,
- reproducibility.

Randomness must be explicit.

---

# 21. Randomness

Randomness must never be hidden inside arbitrary UI code.

For systems such as:

- random players,
- random countries,
- pack opening,
- daily challenges,

random generation should be controlled by a dedicated abstraction.

This makes randomness testable.

---

# 22. Client Trust Boundary

The browser is an untrusted environment.

The client must never be considered authoritative for:

- final scores,
- rewards,
- achievements,
- probabilities,
- ownership,
- permissions,
- competitive results.

For competitive systems:

```text
Client
   ↓
Action
   ↓
Server
   ↓
Validation
   ↓
Game Rules
   ↓
Result
```

---

# 23. Football Data Boundary

Football data is treated as external domain data.

External APIs must not leak directly throughout the application.

Instead:

```text
External Football API
        ↓
Integration Adapter
        ↓
Normalization
        ↓
Football Domain Model
        ↓
Application
        ↓
UI
```

This prevents the entire application from becoming coupled to one external provider.

---

# 24. Canonical Football Data

FootballMiniverse should maintain canonical internal representations for important football entities.

Examples:

```text
Player
Club
Country
Competition
Career
Season
Position
```

External provider schemas must not become the application's universal data model.

---

# 25. External API Strategy

External football APIs are integrations, not sources of truth for application architecture.

An adapter should translate:

```text
Provider Model
        ↓
FootballMiniverse Model
```

If the provider changes:

```text
Provider A
   ↓
Adapter
   ↓
FootballMiniverse Domain
```

can become:

```text
Provider B
   ↓
Adapter
   ↓
FootballMiniverse Domain
```

without requiring widespread application changes.

---

# 26. Caching Strategy

Football data often changes less frequently than it is requested.

Therefore caching should be used where appropriate.

Potential cacheable data includes:

- player profiles,
- club information,
- country information,
- historical careers,
- competitions,
- squad information.

Caching must always consider freshness requirements.

Never cache mutable user-specific data without understanding invalidation behavior.

---

# 27. Shared Components vs Feature Components

Not everything belongs in a global component library.

Use shared components for genuinely reusable UI primitives.

Examples:

```text
Button
Modal
Dialog
Input
Tooltip
Avatar
Card
```

Feature-specific components remain inside their feature.

Example:

```text
games/tic-tac-toe/components/TicTacToeBoard
```

should not become:

```text
components/TicTacToeBoard
```

unless it is genuinely shared.

---

# 28. Shared Utilities

Global utilities must remain small and intentional.

Do not create:

```text
utils/
    everything.ts
```

Prefer focused utilities with explicit responsibilities.

Examples:

```text
formatDate
formatCurrency
shuffle
generateId
```

Domain logic must not be hidden inside generic utility modules.

---

# 29. State Management

State must live at the lowest appropriate level.

Prefer:

```text
Local UI State
      ↓
Feature State
      ↓
Server State
      ↓
Global Platform State
```

Do not make everything global.

Global state should be introduced only when multiple independent areas genuinely require shared state.

---

# 30. Server State vs Client State

The architecture distinguishes between:

## Server State

Data owned by the backend.

Examples:

- user profile,
- player data,
- saved squad,
- collection,
- game history.

---

## Client State

Temporary interaction state.

Examples:

- selected player,
- open modal,
- current drag position,
- current board selection,
- animation state.

Do not persist temporary UI state unnecessarily.

---

# 31. Data Ownership

Every piece of data should have one clear owner.

For example:

```text
User Profile
    → Profile Module

Player
    → Football Data Module

Game Result
    → Game Module

Achievement
    → Achievement Module

Dream Squad
    → Squad Module
```

Other modules may consume the data through defined contracts.

They should not directly manipulate another module's persistence model.

---

# 32. Cross-Module Communication

Modules should communicate through explicit contracts.

Preferred:

```text
Game
  ↓
Achievement Application API
```

Avoid:

```text
Game
  ↓
Direct Prisma Query
  ↓
Achievement Table
```

The latter creates hidden coupling.

---

# 33. Database Boundary

Application modules must not scatter raw database queries throughout the UI.

Avoid:

```text
Component
    ↓
Prisma
```

Prefer:

```text
Component
    ↓
Application Use Case
    ↓
Repository / Infrastructure
    ↓
Database
```

---

# 34. Repository Pattern

Repositories may be introduced when they provide meaningful abstraction around persistence.

Do not create repositories mechanically for every table.

A repository is justified when:

- persistence complexity exists,
- multiple implementations are possible,
- domain logic requires a persistence boundary,
- testing benefits from isolation.

A trivial CRUD wrapper around Prisma is not automatically valuable.

---

# 35. Domain Model vs Database Model

Database models and domain models are separate concepts.

A database record represents persistence.

A domain model represents business meaning.

They may look similar.

They are not required to be identical.

Do not allow database structure to dictate the entire domain architecture.

---

# 36. Authentication Boundary

Authentication establishes identity.

Authorization establishes permission.

These are separate concerns.

The application must never assume:

```text
Authenticated = Authorized
```

Authorization must be enforced at the appropriate server-side boundary.

---

# 37. Security Architecture

Security-sensitive operations must be validated server-side.

Examples:

```text
Reward Claims
Score Submission
Collection Updates
Pack Results
Purchases
Permissions
Competitive Results
```

Client-side validation improves UX.

Server-side validation establishes trust.

---

# 38. Observability

The platform should eventually provide structured observability for:

- application errors,
- failed requests,
- game failures,
- performance,
- database problems,
- external API failures.

Observability should be introduced progressively.

Do not build a distributed observability platform before distributed systems exist.

---

# 39. Error Boundaries

Errors must be isolated where possible.

The failure of one game should not crash the entire platform.

The failure of an external football provider should not make unrelated games unusable.

The architecture should favor graceful degradation.

---

# 40. Performance Boundaries

Performance-sensitive features should have clear boundaries.

Examples:

```text
Game Rendering
Player Search
Player Images
Large Squad Lists
Leaderboards
Collection Pages
```

Large datasets should not automatically be loaded into the browser.

Use:

- pagination,
- filtering,
- caching,
- virtualization,
- lazy loading,

when justified by actual requirements.

---

# 41. SEO Architecture

Public football content should be designed with search engines in mind.

Potential indexable content includes:

- player pages,
- club pages,
- game landing pages,
- challenge pages,
- public dream squads.

Private user state should not automatically be indexable.

---

# 42. Shareable State

Shareable experiences should produce stable, safe representations.

For example:

```text
/game/guess-player/result/ABC123
```

The server should be able to reconstruct the intended public result.

Do not rely entirely on browser-local state for content intended to be shared.

---

# 43. Future Mobile Architecture

The initial product is web-first.

The domain and application layers should remain sufficiently independent that a future mobile client could consume the same backend capabilities.

Conceptually:

```text
                FootballMiniverse Backend
                         │
              ┌──────────┴──────────┐
              │                     │
          Web Client           Future Mobile
```

The architecture should not prematurely build a mobile application.

---

# 44. Future Service Extraction

If a module eventually requires independent scaling or deployment, it may be extracted.

Potential candidates could include:

```text
Online Multiplayer
Real-Time Game Sessions
Large-Scale Search
Notifications
Data Ingestion
Analytics
```

Extraction must be driven by real constraints.

The modular monolith is intentionally designed to make future extraction possible.

---

# 45. Architecture Evolution

Architecture is allowed to evolve.

However:

> **Evolution must be intentional, documented and reversible where practical.**

Every significant architectural change should produce an ADR.

---

# 46. Architecture Decision Records

Significant decisions must be recorded in:

```text
docs/adr/
```

Examples:

```text
ADR-0001-why-nextjs.md
ADR-0002-modular-monolith.md
ADR-0003-football-data-provider.md
```

Each ADR should explain:

- Context
- Problem
- Decision
- Alternatives
- Consequences
- Status

---

# 47. Architecture Anti-Patterns

The following patterns are prohibited unless explicitly justified:

### God Modules

One module controlling unrelated functionality.

### God Components

Massive React components containing UI, data fetching and business logic.

### Shared Dumping Grounds

Global folders containing unrelated code.

### Cross-Module Database Access

One feature directly modifying another feature's tables.

### Framework-Coupled Domain

Core business rules depending on React, Next.js, Prisma or Supabase.

### Premature Microservices

Splitting modules into services without operational justification.

### Hidden Global State

Using global state to avoid designing proper boundaries.

### Provider Leakage

Allowing external API schemas to spread throughout the application.

---

# 48. Architecture Review Checklist

Before merging a significant feature, verify:

## Boundaries

- Does the feature belong to the correct module?
- Are responsibilities clearly defined?
- Are dependencies pointing in the correct direction?

## Domain

- Are business rules isolated?
- Can the rules be tested without the UI?

## Data

- Does every data object have a clear owner?
- Are persistence concerns isolated?

## UI

- Is presentation separated from business logic?
- Are reusable components actually reusable?

## Security

- Is the client treated as untrusted?
- Are sensitive operations server-validated?

## Performance

- Is unnecessary client-side work avoided?
- Are large datasets handled appropriately?

## Future Growth

- Could another game be added without modifying unrelated modules?
- Could online multiplayer eventually be introduced?
- Could the football data provider be replaced?

---

# 49. AI Architecture Rules

AI coding agents must:

1. Read this document before making architectural changes.
2. Identify the affected module before implementation.
3. Preserve dependency direction.
4. Avoid direct cross-module persistence access.
5. Keep domain logic independent of UI frameworks.
6. Avoid creating global abstractions without justification.
7. Avoid premature microservices.
8. Avoid introducing new architectural patterns for isolated problems.
9. Update architecture documentation when boundaries change.
10. Create or propose an ADR for significant architectural changes.
11. Never silently bypass an architectural boundary.
12. Prefer existing patterns over inventing new ones.

---

# 50. Architectural North Star

FootballMiniverse architecture should make the following scenario easy:

> A developer should be able to create an entirely new football game without understanding the internal implementation of every other game.

At the same time:

> The platform should be able to provide shared capabilities without forcing every game to reinvent them.

This balance defines the architecture.

---

# 51. Reference Architecture

The conceptual architecture is:

```text
                           FOOTBALLMINIVERSE
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        │                         │                         │
        ▼                         ▼                         ▼
     PLATFORM                  GAMES                    FOOTBALL
        │                         │                         │
  ┌─────┼─────┐       ┌──────────┼──────────┐       ┌──────┼──────┐
  │     │     │       │          │          │       │      │      │
 Users Progress  Social     Tic-Tac-Toe  Wordle   Players Clubs Countries
 Auth  Achievements Sharing  Career Path  Guess    Careers Competitions
        │                         │                         │
        └─────────────────────────┼─────────────────────────┘
                                  │
                                  ▼
                         APPLICATION LAYER
                                  │
                                  ▼
                           DOMAIN LAYER
                                  │
                                  ▼
                        INFRASTRUCTURE LAYER
                                  │
                  ┌───────────────┼────────────────┐
                  │               │                │
                  ▼               ▼                ▼
              PostgreSQL       External APIs     Storage
              / Supabase
```

---

# Non-Negotiable Architectural Principles

- FootballMiniverse starts as a modular monolith.
- Domain logic must remain independent of infrastructure.
- Business rules must not live inside UI components.
- Features own their internal logic.
- Shared code must have a legitimate shared responsibility.
- Modules must communicate through explicit contracts.
- The client is never trusted with authoritative state.
- External provider models must not become domain models.
- New games must be independently developable.
- Microservices require evidence, not enthusiasm.
- Significant architectural changes require documentation.
- AI agents must preserve architectural boundaries.
- Simplicity is preferred until complexity is justified.

---

# Closing Principle

> **The architecture should make the right thing easy and the wrong thing difficult.**

FootballMiniverse must remain simple enough to build quickly, structured enough to remain maintainable, and modular enough to become the football gaming ecosystem we envision.