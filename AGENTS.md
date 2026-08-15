<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# FootballMiniverse Agent Instructions

## Architectural Source of Truth
The documentation under `docs/handbook/` is the single authoritative source of truth:
- `00_PROJECT_VISION.md` — Product vision and non-negotiables
- `01_PRODUCT_PRINCIPLES.md` — Product decision framework
- `02_ENGINEERING_PHILOSOPHY.md` — SOLID, code quality, and engineering standards
- `03_TECH_STACK.md` — Approved technologies and dependency policies
- `04_ARCHITECTURE.md` — Modular monolith layers and dependency direction
- `05_FOLDER_STRUCTURE.md` — Physical folder layout and module ownership rules
- `06_UI_SYSTEM.md` — Visual language, design tokens, and UI principles
- `07_DATABASE.md` — Data modeling and persistence guidelines
- `08_GAME_ENGINE.md` — Game platform, lifecycle, and session contracts
- `09_FOOTBALL_DOMAIN.md` — Canonical football entities and normalization
- `10_DATA_PROVIDER_ARCHITECTURE.md` — External provider isolation and adapters

## Core Rules for AI Agents
1. Never invent architectural patterns or create speculative folders/abstractions.
2. Read before modifying; adhere strictly to the established modular monolith layers (`Presentation -> Application -> Domain <- Infrastructure`).
3. Use Server Components by default; only introduce `"use client"` when genuine interactivity is required.
4. Keep the domain model completely isolated from external data provider formats, databases, and UI components.
5. All code must pass TypeScript strictness (`npm run typecheck`), linting (`npm run lint`), and production build (`npm run build`).
