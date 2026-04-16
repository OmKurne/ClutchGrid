# Clutchgrid

Production-minded MVP for post-match VALORANT improvement, analytics, planning, and lightweight amateur-team workflows.

## Guardrails

- Post-match analysis and planning only
- No live gameplay assistance, overlays, or opponent scouting
- Deterministic, explainable recommendations grounded in user data
- Riot-oriented account linking stays behind provider interfaces, with manual import as a first-class fallback

## What Is In The Repo

The current app includes:

- email/password auth, secure sessions, and onboarding
- linked game account abstractions with mock-provider and manual import paths
- recent match dashboard with filters, summary widgets, and match detail cards
- deterministic analytics and weekly focus plan generation
- team finder with compatibility scoring and connection requests
- lightweight single-elimination tournaments
- VOD review sessions with timestamped notes and collaborator sharing
- map-based composition suggestions driven by curated, explainable rules
- structured logging, analytics instrumentation hooks, and beta-readiness polish

## Quick Start

1. Install Node `22+` and Docker Desktop.
2. Copy the environment template:

```cmd
copy .env.example .env
```

3. Replace these values in `.env` before using the app outside local dev:

- `AUTH_SECRET`
- `INTEGRATION_TOKEN_SECRET`
- `APP_RELEASE`

4. Install dependencies:

```cmd
npm install
```

5. Start Postgres:

```cmd
npm run db:up
```

6. Generate Prisma client, push the schema, and seed local fixtures:

```cmd
npm run db:setup
```

7. Start the app:

```cmd
npm run dev
```

8. Open [http://localhost:3000](http://localhost:3000).

## Validation Commands

```cmd
npm run validate
npm run validate:build
npm run smoke:dev
```

Other useful helpers:

```cmd
npm run check:phase1
npm run check:phase2
```

## Environment Notes

Important variables from [`.env.example`](./.env.example):

- `APP_RELEASE`: release/build label surfaced in structured logs and `/api/health`
- `LOG_LEVEL`: minimum server log level for structured JSON logs
- `AUTH_SECRET`: session and auth signing secret
- `INTEGRATION_TOKEN_SECRET`: server-side encryption secret for provider credentials

In production, placeholder secrets are rejected by [`src/server/env/index.ts`](./src/server/env/index.ts).

## Seeded Local Fixtures

Running `npm run db:seed` creates these reusable local users:

- `demo@valo.local` / `DemoPass123`
- `pending@valo.local` / `PendingPass123`
- `anchor@valo.local` / `DemoPass123`
- `entry@valo.local` / `DemoPass123`
- `igl@valo.local` / `DemoPass123`

The seeded data also includes:

- linked manual and mock-provider accounts
- imported matches with sync runs and provenance
- team-finder profiles and connection states
- tournament records
- VOD review sessions with collaborator notes
- curated composition templates

## Health And Observability

- Health endpoint: [http://localhost:3000/api/health](http://localhost:3000/api/health)
- Structured logging lives in [`src/lib/observability/logger.ts`](./src/lib/observability/logger.ts)
- Product analytics hooks live in [`src/lib/observability/product-analytics.ts`](./src/lib/observability/product-analytics.ts)

## Docs

- Product scope: [`docs/PRD.md`](./docs/PRD.md)
- Architecture and module boundaries: [`docs/architecture.md`](./docs/architecture.md)
- Beta launch checklist: [`docs/beta-checklist.md`](./docs/beta-checklist.md)
