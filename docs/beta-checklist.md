# Beta Checklist

## Local Preflight

- Copy `.env.example` to `.env`
- Replace `AUTH_SECRET` and `INTEGRATION_TOKEN_SECRET` with long random values
- Set `APP_RELEASE` to a recognizable local or staging build label
- Start Postgres with `npm run db:up`
- Run `npm run db:setup`
- Run `npm run validate:build`

## Core Smoke Flows

- Sign up and verify the onboarding redirect works
- Sign in with `demo@valo.local` and confirm protected routes load
- Open `/dashboard/accounts` and run one mock sync or manual import
- Verify `/dashboard` shows recent matches and filter behavior
- Generate or reuse a weekly plan in `/dashboard/plans`
- Open `/dashboard/team-finder` and confirm profile editing plus request flows
- Open `/dashboard/tournaments` and verify organizer plus participant states render
- Open `/dashboard/reviews` and confirm note timeline filtering works
- Open `/dashboard/comp-lab` and confirm recommendations and warning states render

## Release Checks

- Verify `/api/health` returns the expected `release`, `logLevel`, and readiness fields
- Confirm server logs do not expose raw tokens, passwords, or full email addresses
- Confirm manual import, analytics, and weekly-plan flows produce structured product events
- Confirm empty, loading, and error states still read clearly on the main dashboard surfaces

## Known MVP Limits

- Live Riot provider access is intentionally not implemented; beta should use mock or manual import flows
- Background jobs are modeled but sync and analytics execution are still request-driven
- Team finder supports request-to-connect, not real-time chat
- VOD review supports external links and future-ready asset metadata, not uploads or media processing
- Composition suggestions are curated planning guidance, not live match assistance

## Recommended Launch Checklist

- Prepare a staging `.env` with production-grade secrets
- Apply the latest Prisma schema to the beta database
- Seed only non-sensitive demo data for reviewer accounts
- Run `npm run validate:build` on the release commit
- Manually smoke the core flows above with at least one seeded user and one fresh user
- Capture known limitations for beta testers before inviting them in
