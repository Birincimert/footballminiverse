# FootballMiniverse

> **The Universe of Football Minigames.**

---

# Technology Stack

| Status        | Active                           |
| ------------- | -------------------------------- |
| Version       | 1.0.0                            |
| Document Type | Technology Stack                 |
| Owner         | Founder                          |
| Audience      | Developers, Designers, AI Agents |
| Last Updated  | 2026-08-15                       |

---

# 1. Purpose

This document defines the approved technology stack for FootballMiniverse.

It establishes:

* which technologies are part of the platform,
* why they were selected,
* what responsibilities they have,
* how they should be used,
* which alternatives are intentionally avoided,
* and how new dependencies should be evaluated.

The purpose of this document is to prevent technology sprawl and inconsistent implementation.

The default rule is:

> **Use the smallest appropriate technology stack that can support the long-term product vision.**

A new technology must solve a real problem.

Technology must never be introduced simply because it is popular, impressive or convenient for a single feature.

---

# 2. Technology Philosophy

FootballMiniverse follows these technology principles:

1. Prefer mature and well-supported technologies.
2. Prefer the official ecosystem before third-party abstractions.
3. Minimize unnecessary dependencies.
4. Prefer TypeScript-first tooling.
5. Prefer server-side capabilities when they improve security, performance or simplicity.
6. Keep the frontend architecture compatible with future backend evolution.
7. Avoid vendor lock-in where practical.
8. Choose technologies that AI coding agents can reliably understand and maintain.
9. Measure performance rather than optimizing based on assumptions.
10. Every dependency is a long-term maintenance commitment.

---

# 3. Approved Core Stack

The initial production stack is:

| Layer                  | Technology      | Responsibility                                                   |
| ---------------------- | --------------- | ---------------------------------------------------------------- |
| Application Framework  | Next.js         | Full-stack web application framework                             |
| Language               | TypeScript      | Application programming language                                 |
| UI Library             | React           | Component-based user interface                                   |
| Styling                | Tailwind CSS    | Utility-first styling system                                     |
| UI Components          | shadcn/ui       | Accessible reusable UI primitives                                |
| Validation             | Zod             | Runtime schema validation                                        |
| Forms                  | React Hook Form | Form state and validation integration                            |
| Data Fetching          | TanStack Query  | Client-side server-state management where required               |
| Database               | PostgreSQL      | Primary relational database                                      |
| Backend Platform       | Supabase        | Database, authentication and platform services where appropriate |
| ORM                    | Prisma          | Type-safe database access where selected                         |
| Deployment             | Vercel          | Web application hosting and deployment                           |
| Version Control        | Git             | Source control                                                   |
| Repository Hosting     | GitHub          | Collaboration and source hosting                                 |
| Package Manager        | npm             | JavaScript package management                                    |
| Testing                | Vitest          | Unit and integration testing                                     |
| Component / UI Testing | Testing Library | User-focused component testing                                   |
| End-to-End Testing     | Playwright      | Browser-level application testing                                |

This list defines the default stack.

It does not mean every technology must be used immediately.

Unused technologies should not be installed merely because they appear in this document.

---

# 4. Next.js

## Decision

**Next.js is the primary application framework.**

---

## Why Next.js

FootballMiniverse requires more than a client-side game interface.

The platform will eventually require:

* server-rendered pages,
* dynamic player and club pages,
* SEO,
* game pages,
* shareable result pages,
* API endpoints,
* authentication,
* server-side data access,
* caching,
* image optimization,
* metadata,
* social sharing previews,
* scalable routing.

Next.js provides a unified application model for these requirements.

It also provides a strong foundation for deployment on Vercel.

---

## Architectural Role

Next.js is responsible for the application shell and web delivery layer.

It may provide:

* routing,
* layouts,
* server components,
* client components,
* server-side logic,
* route handlers,
* metadata,
* rendering strategies,
* caching,
* image handling,
* application boundaries.

Next.js should not become a dumping ground for arbitrary business logic.

Business rules must remain separated from presentation and framework-specific concerns.

---

## Rules

AI agents must:

* Prefer the App Router architecture.
* Use Server Components by default.
* Introduce Client Components only when client-side behavior is actually required.
* Keep server-only logic out of client components.
* Avoid unnecessary client-side JavaScript.
* Follow current official Next.js conventions.
* Avoid introducing another routing framework.

---

# 5. TypeScript

## Decision

**TypeScript is mandatory.**

JavaScript-only application code is not permitted.

---

## Why TypeScript

FootballMiniverse will contain complex shared data such as:

* players,
* clubs,
* countries,
* competitions,
* careers,
* game states,
* game results,
* squads,
* formations,
* collections,
* cards,
* achievements,
* user profiles.

TypeScript provides compile-time guarantees around these structures.

This becomes increasingly important as the platform grows.

---

## Rules

The following are prohibited unless explicitly justified:

```text
any
@ts-ignore
@ts-nocheck
unsafe type assertions
duplicated domain types
untyped API responses
```

Prefer:

* explicit types,
* discriminated unions,
* type-safe APIs,
* schema inference,
* domain-specific types.

Type definitions should describe the domain rather than merely mirror database tables.

---

# 6. React

## Decision

React is the UI component model used by FootballMiniverse.

React components should represent meaningful pieces of user interface or interaction.

Components must not become containers for unrelated business logic.

---

# 7. Tailwind CSS

## Decision

Tailwind CSS is the primary styling system.

---

## Why Tailwind

Tailwind provides:

* consistent design tokens,
* predictable responsive behavior,
* low CSS overhead,
* rapid iteration,
* close integration with component-based development.

It is particularly suitable for a highly interactive platform containing many game interfaces.

---

## Rules

Do not introduce:

* Bootstrap,
* Material UI,
* arbitrary CSS frameworks,
* competing utility frameworks.

Plain CSS and CSS modules may be used when they provide a genuine advantage for specialized UI behavior.

Tailwind does not justify putting enormous unreadable class strings into components.

Complex styling should be extracted into appropriate abstractions.

---

# 8. shadcn/ui

## Decision

shadcn/ui is the preferred source for reusable UI primitives.

It should be treated as a foundation rather than a visual identity.

FootballMiniverse must maintain its own design language.

---

## Rules

Components may be adapted to FootballMiniverse requirements.

Do not blindly preserve default component styling.

Accessibility must not be sacrificed for visual customization.

---

# 9. Zod

## Decision

Zod is the default runtime validation library.

TypeScript provides compile-time guarantees.

Zod provides runtime guarantees.

Both are necessary when receiving untrusted external data.

---

## Required Validation Boundaries

Runtime validation should be considered at boundaries such as:

* API input,
* API output,
* user input,
* external football data,
* environment variables,
* persisted untrusted data,
* third-party service responses.

Never assume external data is correctly typed merely because TypeScript says it is.

---

# 10. React Hook Form

React Hook Form is the default form-state solution when forms become sufficiently complex to justify a dedicated library.

Simple forms should remain simple.

Do not introduce form libraries for a single input unless there is a real benefit.

Zod may be used with React Hook Form for schema-based validation.

---

# 11. TanStack Query

TanStack Query is approved for client-side server-state management where appropriate.

It should not be introduced simply because an application communicates with a backend.

Server Components, server-side fetching and framework-native data mechanisms should be considered first.

TanStack Query is most appropriate when the client requires behavior such as:

* client-side refetching,
* polling,
* cache synchronization,
* optimistic updates,
* complex server-state interactions.

---

# 12. PostgreSQL

## Decision

PostgreSQL is the primary relational database.

---

## Why PostgreSQL

FootballMiniverse contains highly relational data.

Examples include:

```text
Player
    ↓
Career
    ↓
Club
    ↓
Competition
    ↓
Country
```

and:

```text
User
    ↓
Game Session
    ↓
Game Result
    ↓
Achievement
    ↓
Collection
```

A relational database is appropriate for these relationships, constraints and queries.

PostgreSQL is mature, powerful and well suited for long-term platform development.

---

# 13. Supabase

## Decision

Supabase is the preferred initial backend platform where its services provide meaningful value.

Potential responsibilities include:

* PostgreSQL hosting,
* authentication,
* storage,
* realtime capabilities where justified,
* database tooling.

Supabase is a platform choice, not an excuse to couple every application concern to Supabase-specific APIs.

---

## Architectural Rule

Domain logic must remain portable wherever practical.

The application should not make the assumption that every future backend capability must come from Supabase.

---

# 14. Prisma

## Decision

Prisma is approved as the primary ORM option.

However:

> **Prisma is not the domain model.**

Database schemas and application domain models must not become unnecessarily coupled.

Use Prisma for:

* type-safe database access,
* migrations where appropriate,
* relational querying,
* persistence.

Do not expose Prisma models directly throughout the entire application.

---

# 15. Vercel

## Decision

Vercel is the initial deployment platform.

---

## Why Vercel

FootballMiniverse is built with Next.js.

Vercel provides a natural deployment environment for Next.js applications and enables a streamlined deployment workflow.

The deployment pipeline should support:

```text
Git Push
    ↓
Build
    ↓
Validation
    ↓
Preview Deployment
    ↓
Production Deployment
```

---

## Deployment Philosophy

Production deployment should be automated.

Manual production deployments should not become the normal workflow.

Every meaningful change should be reviewable through a preview environment before production release whenever practical.

---

# 16. Git and GitHub

Git is mandatory for source control.

GitHub is the initial repository platform.

Commit history should describe meaningful development progress.

Preferred commit structure:

```text
feat: add player search
fix: correct career validation
refactor: extract game scoring service
docs: update architecture guidelines
test: add tic tac toe validation tests
chore: update dependencies
```

Avoid meaningless commits such as:

```text
update
changes
stuff
test
final
final2
really-final
```

---

# 17. npm

npm is the initial package manager.

Do not introduce multiple package managers into the same repository.

Do not commit multiple lockfiles.

The repository must contain one authoritative package lock.

---

# 18. Testing

Testing is part of the engineering process, not a final step.

The testing strategy has four levels:

```text
Unit Tests
    ↓
Integration Tests
    ↓
Component Tests
    ↓
End-to-End Tests
```

Not every function requires a test.

Critical business rules do.

Examples:

* player eligibility,
* game scoring,
* answer validation,
* career path logic,
* lineup validation,
* pack probability logic,
* collection rules.

---

# 19. Playwright

Playwright is the preferred end-to-end testing framework.

Critical user journeys should eventually be tested through realistic browser interactions.

Examples:

```text
Open game
    ↓
Start session
    ↓
Make selections
    ↓
Submit answer
    ↓
Receive result
    ↓
Share result
```

---

# 20. Vitest

Vitest is the preferred unit and integration testing framework.

It should be used primarily for deterministic business logic.

Examples:

* scoring algorithms,
* player matching,
* formation validation,
* game rules,
* data transformations.

---

# 21. Environment Configuration

Environment-specific configuration must use environment variables.

Secrets must never be committed to source control.

Examples include:

```text
DATABASE_URL
NEXT_PUBLIC_*
AUTH_*
API_KEYS
SERVICE_KEYS
```

Public environment variables must never contain secrets.

Server-only secrets must never be exposed to client components.

---

# 22. Dependency Policy

Every new dependency creates maintenance cost.

Before adding a dependency, the developer or AI agent must ask:

1. Do we actually need it?
2. Can the existing stack solve the problem?
3. Is the dependency actively maintained?
4. Is it compatible with the current architecture?
5. Does it introduce unnecessary bundle size?
6. Does it create vendor lock-in?
7. Is the problem large enough to justify another dependency?

If the answer is unclear, do not install the dependency yet.

---

# 23. Dependency Approval Rule

AI agents are not permitted to install new production dependencies without justification.

The implementation plan must explain:

* the problem,
* why existing tools are insufficient,
* why the proposed dependency is appropriate,
* what architectural impact it has.

For significant dependencies, the agent should propose an Architecture Decision Record before implementation.

---

# 24. Technology Selection Hierarchy

When solving a problem, prefer solutions in this order:

```text
1. Existing application code
        ↓
2. Existing framework capability
        ↓
3. Existing approved library
        ↓
4. Small internal abstraction
        ↓
5. New dependency
        ↓
6. New external service
```

The further down the list a solution goes, the stronger the justification must be.

---

# 25. Technology We Explicitly Avoid

Unless a future architecture decision changes this policy, FootballMiniverse will not introduce:

* Bootstrap
* jQuery
* Redux for ordinary server state
* Multiple competing UI frameworks
* Multiple competing CSS frameworks
* JavaScript-only application modules
* Unnecessary microservices
* Unnecessary GraphQL
* Unnecessary message queues
* Unnecessary Kubernetes infrastructure
* Unnecessary cloud services
* Multiple ORMs
* Multiple package managers

Avoiding these technologies does not mean they are universally bad.

It means they are not part of the current architectural direction.

---

# 26. Monolith First

FootballMiniverse will begin as a modular monolith.

We will not introduce microservices prematurely.

The initial architecture should be:

```text
                FootballMiniverse
                       │
        ┌──────────────┼──────────────┐
        │              │              │
     Games          Platform        Data
        │              │              │
  Tic-Tac-Toe       Users          Players
  Wordle            Profiles       Clubs
  Career Path       Progress       Countries
  Guess Player      Collections    Competitions
  Dream Squad       Sharing        Careers
```

The modules should have clear boundaries even though they initially live in one deployable application.

If the platform eventually requires service extraction, the boundaries should make that transition possible.

---

# 27. API Philosophy

APIs should be introduced when they provide a meaningful boundary.

Do not create endpoints merely to make the architecture appear sophisticated.

Prefer:

* clear contracts,
* schema validation,
* predictable responses,
* explicit errors,
* authentication boundaries,
* rate limiting where appropriate.

Internal server-side operations should not be unnecessarily exposed as public APIs.

---

# 28. Rendering Philosophy

Use the rendering strategy appropriate to the feature.

Possible strategies include:

* Static rendering
* Server rendering
* Client rendering
* Incremental or cached rendering

The default preference is:

> **Render as much as possible on the server without sacrificing required interactivity.**

Interactive game state belongs on the client when necessary.

Public, indexable football content should prefer server-friendly rendering.

---

# 29. Performance Philosophy

Performance must be considered from the beginning.

Priorities include:

* minimal client JavaScript,
* optimized images,
* efficient data fetching,
* appropriate caching,
* lazy loading,
* code splitting,
* fast navigation,
* responsive interactions.

Do not optimize based on intuition alone.

Use measurements.

---

# 30. Accessibility

Accessibility is part of product quality.

The application should support:

* keyboard navigation,
* semantic HTML,
* accessible labels,
* visible focus states,
* appropriate contrast,
* reduced-motion preferences,
* screen-reader compatibility where appropriate.

Accessibility must not be treated as an afterthought.

---

# 31. Security

Security-sensitive logic must execute on trusted server-side boundaries.

Never trust:

* client-provided scores,
* client-provided permissions,
* client-provided ownership,
* client-provided game results,
* client-provided probabilities,
* client-provided identity claims.

The client is an untrusted environment.

This becomes particularly important once competitive and multiplayer systems are introduced.

---

# 32. AI Implementation Rules

When an AI coding agent works on FootballMiniverse:

1. Read the relevant documentation before modifying code.
2. Follow the approved technology stack.
3. Do not introduce technologies without justification.
4. Prefer existing abstractions.
5. Do not duplicate functionality.
6. Do not silently replace approved technologies.
7. Do not add dependencies merely for convenience.
8. Keep business logic independent from UI where practical.
9. Preserve type safety.
10. Run appropriate validation after implementation.
11. Update documentation when architectural behavior changes.
12. Explain significant deviations from the approved stack.

---

# 33. When The Stack May Change

The technology stack is not immutable.

However, changing a core technology requires a deliberate architectural decision.

A stack change should include:

* Current problem
* Existing limitations
* Proposed replacement
* Alternatives considered
* Migration cost
* Performance impact
* Developer experience impact
* Operational impact
* Long-term consequences
* Migration strategy

Core technologies must not be replaced because a newer framework is trending.

---

# 34. Technology Decision Standard

The question is never:

> "What is the newest technology?"

The question is:

> "What technology gives FootballMiniverse the best long-term engineering outcome for this specific problem?"

---

# 35. Final Stack

The initial FootballMiniverse production architecture is therefore:

```text
                    ┌──────────────────────┐
                    │      Next.js         │
                    │    App Router        │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │       React          │
                    │     TypeScript       │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
       Tailwind CSS        shadcn/ui        Game UI
              │                │                │
              └────────────────┼────────────────┘
                               │
                    ┌──────────▼───────────┐
                    │    Server / Domain   │
                    │       Logic          │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
            Zod             Prisma          APIs
              │                │                │
              └────────────────┼────────────────┘
                               │
                    ┌──────────▼───────────┐
                    │      PostgreSQL      │
                    │       Supabase       │
                    └──────────────────────┘

                    Deployment: Vercel
                    Repository: GitHub
                    Package Manager: npm
```

---

# Non-Negotiable Rules

These rules apply unless explicitly changed through an architectural decision.

* Next.js is the application framework.
* TypeScript is mandatory.
* React is the UI foundation.
* Tailwind CSS is the primary styling system.
* PostgreSQL is the primary database.
* The application begins as a modular monolith.
* npm is the package manager.
* Git is mandatory.
* Production secrets never enter source control.
* AI agents must not introduce dependencies without justification.
* AI agents must not silently change the technology stack.
* Technology choices must serve product requirements.
* Complexity must be justified.
* Framework trends are not architectural reasons.
* Performance and security are product requirements.

---

# Document Authority

This document governs technology selection within FootballMiniverse.

If implementation requirements conflict with this document, the conflict must be surfaced explicitly.

Do not silently violate the technology policy.

Architectural changes must be documented before or alongside implementation.

---

# Closing Principle

> **Technology is a tool. FootballMiniverse is the product.**

The stack exists to make the product fast, reliable, maintainable, enjoyable and scalable.

We do not build around technology.

We choose technology to serve the FootballMiniverse experience.
