# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Folder Structure

| Status | Active |
|---|---|
| Version | 1.0.0 |
| Document Type | Repository & Folder Structure |
| Owner | Founder |
| Audience | Developers, Architects, AI Agents |
| Last Updated | 2026-08-15 |

---

# 1. Purpose

This document defines the physical organization of the FootballMiniverse repository.

Its purpose is to ensure that:

- every file has an obvious home,
- features remain isolated,
- architectural boundaries remain visible,
- shared code does not become a dumping ground,
- AI agents do not invent inconsistent structures,
- new developers can navigate the repository quickly,
- and the project can scale without requiring structural rewrites.

The folder structure is an implementation of the architectural principles defined in:

```text
04_ARCHITECTURE.md
```

The folder structure must therefore reflect architectural boundaries rather than personal organizational preferences.

---

# 2. Core Principle

The repository should communicate the architecture by looking at it.

A developer should be able to answer:

> "Where does this code belong?"

without reading the entire application.

The primary organizational principle is:

> **Organize around features and responsibilities, not file types.**

---

# 3. Repository Root

The expected high-level structure is:

```text
footballminiverse/
│
├── .github/
│
├── .vscode/
│
├── app/
│
├── components/
│
├── features/
│
├── lib/
│
├── server/
│
├── public/
│
├── scripts/
│
├── docs/
│
├── tests/
│
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── LICENSE
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.ts
├── eslint.config.*
├── postcss.config.*
└── .gitignore
```

This structure represents the initial architectural direction.

Not every folder needs to contain code immediately.

Folders should be introduced when their responsibility becomes real.

---

# 4. Root Directory Responsibilities

The repository root should remain intentionally small.

Root-level files should generally be limited to:

- project configuration,
- repository metadata,
- development instructions,
- package management,
- build configuration.

Application code must not accumulate in the root directory.

---

# 5. `app/`

## Responsibility

`app/` is the Next.js App Router boundary.

It contains:

- routes,
- layouts,
- route-level loading states,
- route-level error boundaries,
- route handlers where appropriate,
- metadata,
- route composition.

Example:

```text
app/
│
├── layout.tsx
├── page.tsx
├── globals.css
│
├── games/
│   ├── page.tsx
│   │
│   ├── tic-tac-toe/
│   │   └── page.tsx
│   │
│   ├── guess-the-player/
│   │   └── page.tsx
│   │
│   └── career-path/
│       └── page.tsx
│
├── players/
│   └── [playerId]/
│       └── page.tsx
│
└── api/
    └── ...
```

---

## Rules

`app/` should primarily describe **where a user goes**.

It should not become the home of complex business logic.

Avoid:

```text
app/
    games/
        ...
        complex-game-engine.ts
        database-queries.ts
        player-matching.ts
```

Prefer:

```text
app/
    games/
        ...
```

with the actual implementation owned by the appropriate feature or server module.

---

# 6. Route Handlers

Route handlers may exist inside:

```text
app/api/
```

when an HTTP boundary is actually required.

They should remain thin.

Preferred:

```text
HTTP Request
     ↓
Route Handler
     ↓
Application Use Case
     ↓
Domain
     ↓
Infrastructure
```

Avoid putting complete business workflows inside route handlers.

---

# 7. `features/`

## Responsibility

`features/` contains product capabilities and feature-specific business logic.

This is one of the most important directories in the repository.

Example:

```text
features/
│
├── games/
│
├── players/
│
├── clubs/
│
├── countries/
│
├── competitions/
│
├── careers/
│
├── squads/
│
├── collections/
│
├── packs/
│
├── achievements/
│
├── profiles/
│
├── social/
│
└── daily-challenges/
```

A feature owns the logic necessary to provide its capability.

---

# 8. Game Features

Games should live under:

```text
features/games/
```

Example:

```text
features/
└── games/
    │
    ├── tic-tac-toe/
    │
    ├── guess-the-player/
    │
    ├── career-path/
    │
    ├── lineup-guess/
    │
    ├── football-wordle/
    │
    └── pack-opening/
```

Each game is an independently understandable module.

---

# 9. Game Feature Structure

A small game may begin with a simple structure:

```text
features/games/guess-the-player/

├── components/
├── domain/
├── hooks/
├── game.ts
├── types.ts
└── index.ts
```

As complexity grows, it may evolve into:

```text
features/games/guess-the-player/

├── components/
│   ├── GuessInput.tsx
│   ├── PlayerResult.tsx
│   └── GameBoard.tsx
│
├── domain/
│   ├── entities/
│   ├── rules/
│   ├── scoring/
│   └── types.ts
│
├── application/
│   ├── start-game.ts
│   ├── submit-guess.ts
│   └── complete-game.ts
│
├── infrastructure/
│   └── repositories/
│
├── hooks/
│   └── useGuessThePlayer.ts
│
├── types.ts
└── index.ts
```

The structure should grow with complexity.

Do not create empty architectural layers merely to satisfy a template.

---

# 10. `components/`

## Responsibility

`components/` contains genuinely reusable UI components.

Examples:

```text
components/
│
├── ui/
│   ├── Button.tsx
│   ├── Dialog.tsx
│   ├── Input.tsx
│   ├── Card.tsx
│   └── ...
│
├── layout/
│   ├── Header.tsx
│   ├── Footer.tsx
│   └── Navigation.tsx
│
└── football/
    ├── PlayerAvatar.tsx
    ├── ClubLogo.tsx
    ├── PlayerCard.tsx
    └── CountryFlag.tsx
```

---

# 11. Shared Component Rule

A component belongs in `components/` only when it is genuinely shared.

Do not move a component into the global component directory simply because it is visually reusable.

For example:

```text
features/games/tic-tac-toe/components/TicTacToeBoard.tsx
```

belongs to the game.

It should not become:

```text
components/TicTacToeBoard.tsx
```

unless another independent feature genuinely needs it.

---

# 12. `components/ui/`

`components/ui/` contains low-level reusable interface primitives.

Examples:

- Button
- Input
- Dialog
- Dropdown
- Tooltip
- Tabs
- Badge
- Card

These components should remain domain-agnostic.

A Button should not know what a football player is.

---

# 13. `components/football/`

This directory contains reusable football-specific presentation components.

Examples:

```text
PlayerAvatar
PlayerCard
ClubLogo
CountryFlag
CompetitionBadge
PlayerRating
```

These components may understand football concepts.

They should not contain game-specific rules.

---

# 14. `lib/`

## Responsibility

`lib/` contains small, reusable technical utilities and framework-adjacent helpers.

Examples:

```text
lib/
├── utils/
├── constants/
├── env/
├── formatting/
└── client/
```

`lib/` must remain small.

It is not a replacement for proper feature ownership.

---

# 15. The `lib/` Anti-Pattern

The following is prohibited:

```text
lib/
├── everything.ts
├── helpers.ts
├── services.ts
├── logic.ts
└── misc.ts
```

Generic names usually indicate unclear ownership.

If code belongs to a feature, put it in the feature.

If code belongs to the server, put it in `server/`.

If code is a reusable UI component, put it in `components/`.

---

# 16. `server/`

## Responsibility

`server/` contains server-only infrastructure and application services that do not naturally belong to one feature.

Example:

```text
server/
│
├── db/
│   ├── client.ts
│   └── ...
│
├── auth/
│   └── ...
│
├── cache/
│   └── ...
│
├── integrations/
│   ├── football/
│   └── ...
│
└── services/
    └── ...
```

Server-only modules must never be imported into client components.

---

# 17. `server/db/`

This directory contains database infrastructure.

Examples:

```text
server/db/
├── client.ts
├── transactions.ts
└── ...
```

Database implementation details must remain behind appropriate boundaries.

Do not import the database client directly into arbitrary UI components.

---

# 18. `server/integrations/`

External service integrations belong here when they are shared infrastructure.

Example:

```text
server/integrations/
└── football/
    ├── provider-client.ts
    ├── mapper.ts
    ├── schemas.ts
    └── types.ts
```

The integration layer is responsible for translating external provider data into FootballMiniverse-compatible representations.

---

# 19. Feature-Specific Infrastructure

Not all infrastructure belongs in `server/`.

If an integration is exclusively owned by a feature, it should remain within that feature.

Example:

```text
features/games/pack-opening/infrastructure/
```

Shared infrastructure belongs in:

```text
server/
```

This distinction prevents the server directory from becoming another dumping ground.

---

# 20. `public/`

## Responsibility

`public/` contains static assets served directly by the application.

Examples:

```text
public/
├── images/
├── icons/
├── fonts/
├── logos/
└── ...
```

Only assets that genuinely need direct public access should live here.

---

# 21. Football Images and External Assets

Large collections of player images, club logos or other dynamic football data should not automatically be committed to `public/`.

Potential approaches include:

- external image providers,
- object storage,
- CDN-backed assets,
- optimized remote images.

The appropriate solution will be determined when the football data architecture is finalized.

---

# 22. `scripts/`

## Responsibility

`scripts/` contains development and maintenance automation.

Examples:

```text
scripts/
├── seed-database.ts
├── import-players.ts
├── validate-football-data.ts
├── generate-assets.ts
└── ...
```

Scripts must not become hidden production application logic.

If a script contains reusable domain logic, that logic should live in an appropriate module.

---

# 23. `tests/`

Testing should primarily live close to the code being tested.

However, repository-level tests may exist under:

```text
tests/
```

Example:

```text
tests/
├── e2e/
├── integration/
└── fixtures/
```

Feature-specific unit tests should generally live alongside their feature.

Example:

```text
features/games/guess-the-player/
├── domain/
│   ├── scoring.ts
│   └── scoring.test.ts
```

This keeps tests close to the behavior they verify.

---

# 24. `docs/`

Documentation is a first-class repository citizen.

The structure is:

```text
docs/
│
├── handbook/
│
├── adr/
│
├── prompts/
│
└── diagrams/
```

---

# 25. `docs/handbook/`

This directory contains stable engineering and product documentation.

Current structure:

```text
docs/handbook/

├── 00_PROJECT_VISION.md
├── 01_PRODUCT_PRINCIPLES.md
├── 02_ENGINEERING_PHILOSOPHY.md
├── 03_TECH_STACK.md
├── 04_ARCHITECTURE.md
├── 05_FOLDER_STRUCTURE.md
├── 06_UI_SYSTEM.md
├── 07_DATABASE.md
├── 08_GAME_ENGINE.md
├── 09_AI_CONSTITUTION.md
└── 10_ROADMAP.md
```

The handbook describes how FootballMiniverse should operate.

---

# 26. `docs/adr/`

Architecture Decision Records document significant technical decisions.

Example:

```text
docs/adr/

ADR-0001-why-nextjs.md
ADR-0002-modular-monolith.md
ADR-0003-football-data-provider.md
```

ADRs preserve historical context.

The handbook describes the current state.

ADRs explain why important decisions were made.

---

# 27. `docs/prompts/`

This directory contains reusable AI-agent instructions.

Examples:

```text
docs/prompts/

feature-development.md
bug-fix.md
refactoring.md
code-review.md
architecture-review.md
```

Prompts must not override the handbook.

They are implementation tools.

The hierarchy is:

```text
Constitution / Handbook
        ↓
Architecture
        ↓
Feature Requirements
        ↓
AI Prompt
```

---

# 28. `docs/diagrams/`

Architecture and system diagrams belong here.

Examples:

```text
docs/diagrams/

system-architecture.md
game-engine.md
data-flow.md
authentication-flow.md
deployment.md
```

Diagrams should remain synchronized with architectural documentation.

---

# 29. `.github/`

`.github/` contains GitHub-specific automation and repository configuration.

Example:

```text
.github/
├── workflows/
├── ISSUE_TEMPLATE/
└── pull_request_template.md
```

CI/CD workflows belong here.

---

# 30. `.vscode/`

`.vscode/` contains shared editor configuration when useful.

Examples:

```text
.vscode/
├── settings.json
├── extensions.json
└── tasks.json
```

Editor configuration should improve consistency without becoming mandatory for application execution.

---

# 31. `AGENTS.md`

`AGENTS.md` contains concise instructions for AI coding agents operating in the repository.

It should point agents toward the authoritative documentation.

It must not duplicate the entire handbook.

The handbook remains the source of truth.

---

# 32. `CLAUDE.md`

`CLAUDE.md` contains Claude-specific repository guidance when required.

It should remain concise.

Architecture must not be duplicated independently across AI instruction files.

---

# 33. Documentation Authority Hierarchy

When instructions conflict, use the following order:

```text
1. Explicit current user requirement
        ↓
2. Project Constitution / Handbook
        ↓
3. Architecture Decision Records
        ↓
4. Feature Specification
        ↓
5. AI Agent Instructions
        ↓
6. Existing Implementation
```

Existing code must not automatically be considered correct.

If code violates documented architecture, the conflict should be surfaced.

---

# 34. Import Boundaries

Imports should respect architectural boundaries.

Preferred:

```text
app
 ↓
features
 ↓
domain
```

and:

```text
features
 ↓
server infrastructure
```

only through appropriate contracts.

Avoid:

```text
feature A
   ↓
feature B internal file
```

Instead, feature A should consume a public contract exposed by feature B.

---

# 35. Public Module APIs

Each sufficiently complex feature should expose a controlled public surface.

Example:

```text
features/games/guess-the-player/

├── index.ts
├── domain/
├── application/
├── components/
└── infrastructure/
```

Other modules should preferably import from:

```text
features/games/guess-the-player
```

rather than:

```text
features/games/guess-the-player/domain/internal/private-file
```

This creates a modular boundary.

---

# 36. Barrel Export Rule

Barrel files such as:

```text
index.ts
```

should be used intentionally.

Do not automatically export every file.

Only expose APIs that are meant to be consumed externally.

This prevents accidental coupling.

---

# 37. File Naming

Use consistent naming.

## React Components

```text
PascalCase.tsx
```

Example:

```text
PlayerCard.tsx
GameBoard.tsx
```

## Hooks

```text
useCamelCase.ts
```

Example:

```text
useGameSession.ts
```

## Utilities

```text
camelCase.ts
```

Example:

```text
formatPlayerName.ts
```

## Tests

Prefer:

```text
feature.test.ts
```

or:

```text
feature.spec.ts
```

depending on the testing environment.

---

# 38. Folder Naming

Folders should use lowercase kebab-case.

Preferred:

```text
guess-the-player/
daily-challenges/
football-wordle/
```

Avoid:

```text
GuessThePlayer/
DailyChallenges/
football_wordle/
```

---

# 39. Route Naming

Routes should follow web conventions.

Preferred:

```text
/games
/games/guess-the-player
/players/lionel-messi
/clubs/barcelona
```

Avoid unnecessary route nesting.

URLs should describe the user's mental model of the product.

---

# 40. Environment Files

Environment files belong at the repository root.

Examples:

```text
.env.local
.env.example
```

Secrets must never be committed.

`.env.example` should document required variables without containing real credentials.

---

# 41. Generated Files

Generated artifacts must not be manually edited.

Examples may include:

```text
.next/
coverage/
generated/
```

Generated directories should be ignored by Git when appropriate.

If generated source is intentionally committed, that decision must be documented.

---

# 42. Temporary Files

Temporary development artifacts must not accumulate in the repository.

Do not commit:

```text
temp/
tmp/
debug/
backup/
old/
new/
final/
final2/
```

If an artifact is important, give it a meaningful architectural home.

---

# 43. Feature Ownership Rule

Every piece of code should have a clear owner.

Ask:

> "Which feature or system would be responsible for maintaining this code?"

If the answer is unclear, the code probably belongs in the wrong location.

---

# 44. Promotion Rule

Feature-local code may become shared code only after demonstrating real reuse.

The process is:

```text
Feature-local
      ↓
Used by multiple features
      ↓
Generalized
      ↓
Moved to shared module
```

Do not build generic abstractions before reuse exists.

---

# 45. Extraction Rule

When a feature becomes large, extract internal modules before creating global abstractions.

For example:

```text
features/games/football-wordle/
```

may evolve into:

```text
football-wordle/
├── domain/
├── application/
├── infrastructure/
├── components/
└── hooks/
```

It should not immediately become:

```text
domain/
services/
managers/
helpers/
```

at the repository root.

---

# 46. Architecture Through Folders

The directory tree should make invalid dependencies uncomfortable.

For example:

```text
features/games/
```

should not need to know the internal implementation of:

```text
features/profiles/
```

If it does, the dependency should be explicit and justified.

---

# 47. Expected Mature Structure

As FootballMiniverse grows, the repository may evolve toward:

```text
footballminiverse/
│
├── .github/
│
├── .vscode/
│
├── app/
│   ├── (marketing)/
│   ├── games/
│   ├── players/
│   ├── clubs/
│   ├── profile/
│   └── api/
│
├── components/
│   ├── ui/
│   ├── layout/
│   └── football/
│
├── features/
│   ├── games/
│   │   ├── tic-tac-toe/
│   │   ├── guess-the-player/
│   │   ├── career-path/
│   │   ├── lineup-guess/
│   │   ├── football-wordle/
│   │   └── pack-opening/
│   │
│   ├── players/
│   ├── clubs/
│   ├── countries/
│   ├── careers/
│   ├── squads/
│   ├── collections/
│   ├── achievements/
│   ├── profiles/
│   └── social/
│
├── lib/
│   ├── utils/
│   ├── constants/
│   ├── env/
│   └── formatting/
│
├── server/
│   ├── db/
│   ├── auth/
│   ├── cache/
│   └── integrations/
│
├── public/
│
├── scripts/
│
├── tests/
│   ├── e2e/
│   ├── integration/
│   └── fixtures/
│
├── docs/
│   ├── handbook/
│   ├── adr/
│   ├── prompts/
│   └── diagrams/
│
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── LICENSE
├── package.json
├── package-lock.json
├── tsconfig.json
└── next.config.ts
```

This is a target structure.

It must not be created in full before the corresponding systems exist.

---

# 48. Structure Evolution

The folder structure is expected to evolve.

However, structural changes must follow the architecture.

A folder may be:

- created,
- renamed,
- merged,
- extracted,
- relocated,

when the change improves architectural clarity.

Large structural changes should be documented.

---

# 49. AI Folder Placement Rules

Before creating a file, an AI agent must determine:

1. What responsibility does this file have?
2. Which feature owns that responsibility?
3. Is the code UI, domain, application or infrastructure?
4. Is it feature-specific or genuinely shared?
5. Is it client-only or server-only?
6. Does it cross a module boundary?
7. Does an existing abstraction already provide this capability?

Only after answering these questions should the file be created.

---

# 50. AI Anti-Patterns

AI agents must not:

- create random utility files,
- create duplicate components,
- place business logic inside pages,
- place database queries inside UI components,
- create global state unnecessarily,
- create new root directories without justification,
- create generic `helpers.ts` files for unrelated logic,
- duplicate types across features,
- bypass public module APIs,
- reorganize the repository without an architectural reason.

---

# 51. Folder Structure Review Checklist

Before merging a feature:

### Ownership

- Does every new file have a clear owner?

### Location

- Is the file in the correct architectural layer?

### Scope

- Is feature-specific code staying inside the feature?

### Reuse

- Is shared code genuinely shared?

### Dependencies

- Are imports crossing boundaries intentionally?

### Server / Client

- Are server-only modules protected from client imports?

### Documentation

- Does a structural change require an architecture update?

---

# 52. Non-Negotiable Rules

- Organize primarily around features and responsibilities.
- `app/` defines routes, not business logic.
- `features/` owns product capabilities.
- `components/` contains genuinely shared UI.
- `lib/` remains small and intentional.
- `server/` contains shared server-side infrastructure.
- Feature-specific infrastructure stays within the feature.
- Database access must not leak into presentation.
- Domain logic must not live in route files.
- Global abstractions require real reuse.
- New root directories require justification.
- AI agents must follow established ownership boundaries.
- Generated and temporary files must not pollute the repository.
- Folder structure must communicate architecture.

---

# Closing Principle

> **A good folder structure is not about putting files somewhere convenient. It is about making the architecture visible.**

The FootballMiniverse repository should remain understandable as the product grows from its first game to dozens of games, millions of football records and eventually a global football gaming ecosystem.

If a developer cannot determine where new code belongs, the architecture is not clear enough.

The folder structure must make the correct decision obvious.