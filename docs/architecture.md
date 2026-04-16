# MVP Architecture

`docs/PRD.md` remains the product source of truth. This document translates that scope into the repository layout, module seams, and service boundaries used by the current MVP.

## Design Goals

- Keep the web app modular without prematurely splitting into microservices
- Separate UI composition from business rules and infrastructure concerns
- Preserve clean seams for auth, provider-based imports, analytics, planning, and collaboration modules
- Prefer deterministic domain logic that can be unit tested without rendering the UI
- Keep observability, environment validation, and seed data strong enough for beta iteration

## Proposed Folder Structure

```text
.
|-- docs/
|   |-- PRD.md
|   `-- architecture.md
|-- prisma/
|   |-- schema.prisma
|   `-- seed.ts
|-- public/
|-- src/
|   |-- app/
|   |   |-- (auth)/
|   |   |   |-- sign-in/
|   |   |   `-- sign-up/
|   |   |-- (protected)/
|   |   |   |-- (dashboard)/
|   |   |   `-- onboarding/
|   |   |-- api/
|   |   |   `-- health/
|   |   |-- error.tsx
|   |   |-- globals.css
|   |   |-- layout.tsx
|   |   |-- loading.tsx
|   |   |-- not-found.tsx
|   |   `-- page.tsx
|   |-- components/
|   |   |-- forms/
|   |   |-- layout/
|   |   `-- primitives/
|   |-- features/
|   |   |-- analytics/
|   |   |   |-- domain/
|   |   |   `-- server/
|   |   |-- auth/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- composition-lab/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- dashboard/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- game-accounts/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- profile/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- team-finder/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- tournaments/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   |-- vod-reviews/
|   |   |   |-- domain/
|   |   |   |-- server/
|   |   |   `-- ui/
|   |   `-- weekly-plans/
|   |       |-- domain/
|   |       |-- server/
|   |       `-- ui/
|   |-- lib/
|   |   `-- observability/
|   `-- server/
|       |-- db/
|       `-- env/
|-- eslint.config.mjs
|-- next.config.ts
|-- package.json
|-- postcss.config.mjs
|-- tailwind.config.ts
|-- tsconfig.json
`-- vitest.config.ts
```

## Module Boundaries

- `src/app`: route-level composition, metadata, layouts, route handlers, and loading/error boundaries
- `src/components`: reusable UI primitives, page-shell building blocks, and shared accessible form feedback
- `src/features`: domain-oriented modules that group logic by product area
- `src/lib`: shared, framework-light helpers such as formatting, class utilities, form-state helpers, and observability hooks
- `src/server`: infrastructure concerns like environment parsing and Prisma client setup
- `prisma`: relational schema and development seed data

## Module Sequence

1. Auth, sessions, protected routes, onboarding, and profile persistence
2. Linked game accounts, sync orchestration, audit logs, and manual import fallback
3. Match dashboard read models, filters, summary widgets, and detail cards
4. Deterministic analytics rules, persisted insight storage, and weekly action planning
5. Extension modules: team finder, tournaments, VOD review, and comp lab
6. Production hardening: accessibility, observability, test coverage, and beta-readiness docs

## Architectural Notes

- Auth and onboarding business rules live under feature services, while route files stay focused on composition and guards
- Provider-specific account sync logic belongs behind interfaces in `src/features/game-accounts/domain`
- The account workspace under `src/features/game-accounts` keeps provider adapters, secure token handling, sync orchestration, and UI shells separate
- Analytics rules should remain deterministic-first and unit testable in `src/features/analytics/domain`
- Weekly plans should consume persisted analytics through typed contracts instead of reparsing raw summary rows in UI code
- Team finder, tournaments, VOD review, and comp lab each keep scoring or recommendation logic in server/domain layers rather than in route components
- Structured logging and product analytics hooks live in `src/lib/observability` so beta instrumentation stays reusable across modules
- Route handlers and server actions can call into feature services, but should not own core business rules
- Prisma models now reflect the full MVP breadth while still keeping later automation hooks optional
- Manual import and mock provider flows are intentionally first-class so the app remains usable even before any approved live provider connection exists
