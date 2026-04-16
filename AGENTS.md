# AGENTS.md

## UI/UX Standards
- Desktop-first, responsive design
- Clean, fast, minimal interface
- Every insight should lead to an action
- Use empty states, loading states, and error states everywhere they matter
- Keep dashboard widgets scannable
- Avoid clutter and avoid dark patterns

## Testing Expectations
For every meaningful phase:
- run typecheck
- run lint
- add focused tests for critical business logic
- include at least one happy-path test for major services
- include edge-case tests for analytics logic

## Delivery Expectations
When asked to implement a phase:
1. restate the scope briefly in your own words
2. inspect the current codebase before editing
3. propose the files you expect to touch
4. implement only the requested phase unless dependency work is unavoidable
5. run validation steps
6. summarize what changed, what remains, and any risks or follow-ups

## Coding Conventions
- Prefer named functions for non-trivial server logic
- Keep React components focused and composable
- Avoid deeply nested conditional rendering
- Prefer small utility functions over repeated inline transformations
- Use descriptive names instead of abbreviations
- Document only where it adds clarity; avoid noisy comments

## Analytics Engine Rules
- Deterministic first
- Explainable outputs only
- Use minimum sample thresholds
- Compare user performance to their own baseline before any global comparison
- Every insight must include evidence, confidence, and recommendation
- Recommendations should never overclaim certainty

## Riot Integration Abstraction
Treat Riot integration as a provider implementation hidden behind interfaces. The rest of the app must not depend tightly on Riot-specific logic. The codebase should support a fallback manual import mode if provider access is unavailable.

## Security and Privacy
- Store only necessary data
- Keep secrets out of the client
- Use secure session handling
- Log safely without leaking tokens or sensitive identifiers
- Preserve auditability for sync and import workflows

## What Good Output Looks Like
Good output is:
- production-minded
- typed
- validated
- testable
- modular
- easy to read
- easy to extend
- aligned with the PRD

## What Bad Output Looks Like
Bad output is:
- giant unstructured files
- brittle UI-driven business logic
- fake analytics with no evidence
- hidden assumptions
- vague TODO-heavy code with no boundaries
- premature complexity that slows iteration