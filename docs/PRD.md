# PRD: VALORANT Player Improvement Platform MVP

## 1. Document Overview

**Product Name:** VALORANT Improvement OS (working title)
**Version:** MVP v1
**Prepared By:** High-level product and engineering planning draft
**Audience:** Founder, product engineer, full-stack engineer, AI engineer, designer, QA
**Primary Goal:** Build a player-consented VALORANT companion platform that helps users improve through post-match analysis, team discovery, tournament participation, VOD review, and map-aware team composition guidance.

---

## 2. Executive Summary

This MVP is a post-game, player-consented VALORANT platform focused on improvement rather than gameplay assistance. The product will allow users to:

1. Log in and create an account
2. Connect a Riot account, subject to approved API / RSO access
3. Import and view recent match history
4. Analyze recent performance patterns across maps, agents, and outcomes
5. Generate weekly improvement plans
6. Discover compatible teammates
7. Join lightweight tournaments
8. Upload or annotate VOD reviews after matches
9. Receive team composition suggestions based on selected map and preferred roles

The MVP must remain safely outside live competitive integrity violations. All analysis is post-match or pre-plactice/team-planning oriented and should avoid opponent scouting or live coaching.

---

## 3. Product Vision

Create the most actionable improvement dashboard for serious low-to-mid elo VALORANT players and amateur teams.

Instead of being “another tracker,” this product should answer:

* What am I doing badly right now?
* Which maps and agents are hurting my rank?
* What should I practice this week?
* Which teammates fit my role and schedule?
* What comp should our squad test on this map?
* How do we review our VODs together simply?

---

## 4. Problem Statement

Current player tools are fragmented:

* Match history tools show data but do not prescribe training actions
* Team finding is usually unstructured and noisy
* Small-community tournament tooling is clunky
* VOD review is manual and scattered across Discord/Drive
* Team comp guidance is often static content, not personalized

Players lack one integrated workflow for improvement.

---

## 5. Goals and Non-Goals

### Goals

* Deliver a usable MVP for solo players and amateur teams
* Support Riot-compliant, player-consented, post-match analysis
* Convert raw data into actionable recommendations
* Ship quickly with clean architecture and future extensibility
* Make the system Codex-friendly for rapid implementation

### Non-Goals

* No live in-match assistance
* No enemy scouting workflows
* No cheat-adjacent overlays or hidden information
* No advanced esports analytics pipeline in MVP
* No fully automated VOD event extraction in MVP unless trivial to add later

---

## 6. Target Users

### Primary User: Solo Ranked Improver

* Rank: Iron to Ascendant, especially Bronze to Diamond
* Pain: wants to improve but does not know what to focus on
* Jobs to be done:

  * understand poor performance patterns
  * select better agents/maps to queue
  * receive a weekly training plan

### Secondary User: Duo/Trio or Amateur Team

* Pain: inconsistent squad, poor coordination, no simple review tooling
* Jobs to be done:

  * find role-compatible teammates
  * test map-based comps
  * annotate VODs together
  * run simple tournaments/scrims

### Tertiary User: Community Organizer

* Pain: managing brackets, rosters, and match reporting manually
* Jobs to be done:

  * create and run small tournaments
  * manage participants and basic reporting

---

## 7. MVP Scope

### In Scope

1. Authentication and onboarding
2. Riot account connection flow (if approved)
3. Match import and match history dashboard
4. Performance analytics engine
5. Weekly focus plan generation
6. Team finder
7. Lightweight tournament tool
8. Post-game VOD/review workspace
9. Team comp suggestion by map

### Out of Scope for MVP

* Live match ingestion during a game
* Advanced ML-based coaching
* Full social graph / chat platform
* Marketplace features
* Automated VOD frame-level tactical detection
* Cross-game support

---

## 8. Core User Stories

### Authentication / Onboarding

* As a user, I want to sign up quickly so I can access my dashboard
* As a user, I want to connect my Riot account so my match history can be imported
* As a user, I want to choose my main role, preferred agents, and goals so recommendations are tailored

### Match Dashboard

* As a user, I want to see my last 20 matches so I can review recent performance
* As a user, I want filters by map, agent, queue type, and result
* As a user, I want recent trends so I can detect slumps and strengths

### Pattern Detection

* As a user, I want the system to identify bad maps, weak agents, inconsistent K/D, and poor recent form
* As a user, I want the platform to explain why a trend is important instead of only showing numbers

### Weekly Focus Plan

* As a user, I want a generated weekly “focus on this” plan based on recent matches
* As a user, I want 3–5 concrete priorities, not vague advice

### Team Finder

* As a user, I want to find players by region, role, rank band, language, and play schedule
* As a user, I want compatibility scoring for duo/trio formation

### Tournament Tool

* As an organizer, I want to create small tournaments and invite players/teams
* As a participant, I want to see bracket, match status, and reporting flow

### VOD Review

* As a player, I want to upload or link a VOD and annotate rounds and mistakes
* As a team, I want to leave notes on key timestamps and share feedback

### Team Comp Suggestions

* As a user/team, I want team composition suggestions based on the selected map and available roles
* As a user, I want suggestions to reflect practical role balance rather than generic content

---

## 9. Feature Requirements

## 9.1 Authentication and Account System

### Functional Requirements

* Email/password authentication and OAuth-ready auth layer
* User profile with:

  * display name
  * region
  * rank band
  * main role
  * preferred agents
  * play schedule
  * languages
* Onboarding questionnaire for role, goals, and play style

### Success Criteria

* User can register and land on dashboard in under 2 minutes
* Profile completion > 70% during onboarding in test cohort

---

## 9.2 Riot Account Connection

### Functional Requirements

* Account linking via approved Riot authentication flow if available
* Store external player identity securely
* Support manual fallback data import mode if Riot production access is pending
* Sync recent matches into platform database

### Constraints

* Must be compliant with Riot-approved use cases
* Must clearly state user-consented data usage
* Must avoid unsupported scopes or hidden data collection

### Fallback Strategy

If Riot-approved API flow is unavailable at launch:

* allow manual match import or uploader-compatible structure
* preserve architecture so Riot integration can be swapped in later

---

## 9.3 Match History Dashboard

### Functional Requirements

* Show last 20 matches on default dashboard
* Match cards include:

  * date/time
  * map
  * agent
  * result
  * K/D/A
  * ACS or equivalent stat if available
  * scoreline
* Filters:

  * map
  * agent
  * date range
  * mode/queue
  * win/loss
* Trend widgets:

  * win rate last 20
  * best/worst maps
  * best/worst agents
  * recent performance form

### UX Requirements

* Mobile-friendly but desktop-first
* Match list should be scannable in under 10 seconds

---

## 9.4 Pattern Detection Engine

### Core Detected Patterns

* Bad maps
* Weak agents
* Inconsistent K/D
* Poor recent form
* Optional future flags:

  * over-reliance on one agent
  * role mismatch
  * unstable team queue performance vs solo queue

### Logic Approach

Rules-first analytics engine for MVP.

Examples:

* **Bad maps:** maps where player’s win rate and stat line are materially below personal average across meaningful sample size
* **Weak agents:** agents with below-baseline performance over threshold number of games
* **Inconsistent K/D:** high standard deviation or unstable performance band across recent matches
* **Poor recent form:** downtrend in last 5–10 matches versus previous 10–20

### Output Style

Each pattern must include:

* title
* evidence
* confidence level
* suggested action

Example:

* “Split is currently hurting your results”
* “You are 1–5 on Split in your last 6 matches and your K/D is 0.72 vs 1.01 overall”
* “Suggestion: stop blind-queueing Split on Jett this week; play your controller pool or VOD review 3 Split losses.”

---

## 9.5 Weekly Focus Plan Generator

### Functional Requirements

* Generate a weekly training plan every 7 days or on demand
* Plan contains:

  * top 3 priorities
  * map-specific recommendation
  * agent-specific recommendation
  * queue strategy recommendation
  * review/practice task list
* Plan tone must be actionable and concise

### Example Output

This week focus on:

1. Stop queuing your weakest map without a comfort agent
2. Reduce inconsistency by sticking to two agents
3. Review 3 lost rounds where you died first

### Technical Approach

* Start with deterministic rules and template composition
* Optionally enrich with LLM summarization layer for human-readable coaching tone
* Ensure all advice is grounded in user data

---

## 9.6 Team Finder

### Functional Requirements

* Create public/private player profile for team finding
* Search/filter players by:

  * region
  * rank band
  * preferred role
  * agents
  * schedule
  * language
  * comms style
* Compatibility score based on:

  * rank proximity
  * complementary roles
  * overlapping schedule
  * language match
* Request/connect workflow

### MVP Simplicity

* No real-time chat required
* Use lightweight “request to connect” and contact handoff

---

## 9.7 Tournament Tool

### Functional Requirements

* Create tournament
* Set title, date, size, format, and bracket style
* Register teams or individual players
* Generate simple bracket
* Match reporting flow
* Results display page

### MVP Constraints

* Single elimination only for MVP
* No advanced anti-cheat or referee tooling
* No payments in MVP

---

## 9.8 Post-Game VOD/Review Workspace

### Functional Requirements

* Upload VOD metadata or external link
* Create review session tied to match/map
* Add timestamped notes
* Tag mistakes:

  * positioning
  * aim
  * utility
  * rotation
  * comms
  * economy
* Share notes with teammates

### MVP Constraints

* Manual annotations only
* No automatic round segmentation required initially

---

## 9.9 Team Composition Suggestion by Map

### Functional Requirements

* User selects map
* Optional inputs:

  * preferred role(s)
  * available agents
  * queue size (solo, duo, full team)
  * desired playstyle
* System suggests:

  * balanced comp options
  * role coverage
  * 1–2 alternates
  * composition rationale

### MVP Recommendation Method

Rules + curated comp knowledge base.

Example output structure:

* Recommended core comp
* Why it works on this map
* Flex picks based on player comfort
* Warning if player pool lacks controller/initiation balance

### Important Constraint

This should be framed as **practice/team-planning guidance**, not live match advantage assistance.

---

## 10. Functional Architecture

### Frontend

* Web app, responsive
* Core modules:

  * auth/onboarding
  * dashboard
  * analytics
  * team finder
  * tournaments
  * VOD review
  * team comp lab

### Backend

* REST or typed API layer
* Services:

  * auth service
  * user profile service
  * match ingestion service
  * analytics service
  * recommendations service
  * social/team service
  * tournament service
  * VOD annotation service

### Data Storage

* relational DB for users, matches, notes, tournaments
* object storage for VOD metadata/thumbnails if needed
* cache for repeated analytics queries

### Suggested Stack

* Frontend: Next.js / React
* Backend: Next.js API routes or separate Node/Nest service
* DB: Postgres
* ORM: Prisma
* Auth: Clerk/Auth.js/Supabase Auth
* Storage: S3-compatible bucket
* Background jobs: queue for sync and analysis
* Analytics engine: rules-first service
* LLM layer: optional only for summarization, never as sole source of truth

---

## 11. Data Model (High-Level)

### Entities

* User
* UserProfile
* LinkedGameAccount
* Match
* MatchParticipantSnapshot
* PerformanceSummary
* WeeklyPlan
* TeamFinderProfile
* TeamConnectionRequest
* Tournament
* TournamentTeam
* TournamentMatch
* VodReview
* VodAnnotation
* MapCompTemplate

### Key Relationships

* User has one profile
* User has many matches
* User has many weekly plans
* Tournament has many teams and matches
* VOD review has many annotations
* Map comp template belongs to map and playstyle archetype

---

## 12. Analytics and Recommendation Logic

### Principles

* Deterministic first
* Explainable outputs
* Sample-size aware
* Confidence-scored recommendations
* Avoid overstating weak signals

### Pattern Detection Heuristics

* Minimum match threshold before strong recommendation
* Use rolling windows: 5, 10, 20 matches
* Compare performance to player’s own baseline first, not global population

### Recommendation Strategy

Recommendations should be ranked by:

1. confidence
2. impact on improvement
3. ease of action

---

## 13. UX Principles

* Actionable over analytical
* Clear and non-toxic coaching tone
* Personalized and role-aware
* Minimal clutter on dashboard
* Every insight must answer “what should I do next?”

### Primary Screens

1. Landing page
2. Sign up / onboarding
3. Dashboard
4. Match history detail
5. Weekly focus plan
6. Team finder
7. Tournament page
8. VOD review workspace
9. Team comp lab

---

## 14. Security, Privacy, and Compliance

* Store only necessary user and match data
* Clear consent for linked account data
* Avoid unsupported Riot data access patterns
* No secret scraping or hidden opponent analysis
* Secure authentication, encryption at rest where relevant
* Audit external integration boundaries

---

## 15. Success Metrics

### Activation

* % users who complete onboarding
* % users who connect Riot account
* Time to first insight

### Engagement

* Weekly active users
* Matches imported per user
* Weekly plan views
* Repeat dashboard sessions

### Social / Ecosystem

* Team finder profile completion rate
* Connection requests sent
* Tournaments created
* VOD reviews created

### Quality

* Insight relevance feedback
* Recommendation clickthrough/use rate
* User-reported usefulness of weekly plan

---

## 16. MVP Milestones

## Phase 0: Planning and Compliance Framing

**Objective:** lock product boundaries and data policy

* finalize allowed product behaviors
* define architecture and data models
* draft API integration abstraction
* define fallback mode if Riot approval is pending

**Deliverables:**

* system architecture doc
* data model draft
* scope lock
* risk register

## Phase 1: Foundation

**Objective:** auth, profiles, onboarding, app shell

* auth system
* user profiles
* onboarding
* dashboard shell
* database setup

**Deliverables:**

* working login/signup
* persistent profile
* initial frontend routes

## Phase 2: Match Ingestion and Dashboard

**Objective:** import and display last 20 matches

* Riot connection abstraction
* match sync pipeline
* dashboard cards and filters
* summary metrics

**Deliverables:**

* linked account state
* last 20 matches UI
* filters and trend cards

## Phase 3: Analytics and Weekly Plan

**Objective:** actionable pattern detection and coaching output

* rules engine
* confidence scoring
* weekly plan generator
* insight cards

**Deliverables:**

* bad maps detection
* weak agents detection
* inconsistency and recent form flags
* generated weekly plan

## Phase 4: Team Finder

**Objective:** structured teammate discovery

* profile extension
* search/filter experience
* compatibility scoring
* request workflow

**Deliverables:**

* searchable player pool
* connect request flow

## Phase 5: Tournament Tool

**Objective:** run simple community tournaments

* create tournament flow
* team registration
* bracket generation
* match reporting

**Deliverables:**

* functioning single-elim tournament module

## Phase 6: VOD Review Workspace

**Objective:** post-game annotation experience

* VOD review entity
* timestamped note-taking
* tags and sharing

**Deliverables:**

* review session creation
* note timeline
* shared review page

## Phase 7: Team Comp Suggestion Lab

**Objective:** map-based team composition planner

* comp knowledge base
* map selector
* recommendation logic
* rationale UI

**Deliverables:**

* comp suggestion tool with explanation layer

## Phase 8: QA, Beta, and Instrumentation

**Objective:** stabilize and prepare for pilot users

* analytics instrumentation
* bug fixing
* onboarding polish
* feedback collection loops

**Deliverables:**

* beta-ready product
* KPI instrumentation
* known-issues list

---

## 17. Engineering Risks

* Riot production approval may delay full account-linking experience
* Match data completeness may vary depending on approved scope
* Overly generic recommendations may reduce perceived value
* Team finder may suffer cold start if user base is small
* Tournament/VOD modules may dilute focus if overbuilt too early

### Mitigations

* design clean fallback import mode
* ensure analytics are useful even on 10–20 matches
* keep team finder simple and invite-based initially
* use rules-first explainable logic before ML

---

## 18. Product Risks

* Product may feel too broad for MVP if all modules are equally deep
* Some users may expect live coaching or anti-smurf functionality
* Team comp suggestion may feel static unless tied to role preferences

### Mitigations

* one unified dashboard entry point
* improvement-first messaging
* comp lab framed as squad planning tool

---

## 19. Recommended Delivery Strategy

Ship the product as one unified app, but internally treat it as one core module and four extension modules.

### Core Module

* auth
* linked account
* match dashboard
* analytics
* weekly plan

### Extension Modules

* team finder
* tournaments
* VOD review
* comp lab

This keeps the MVP broad in features while still allowing staged implementation.

---

## 20. Phased Build Prompts for Codex / AI Engineering

These prompts are intended as high-level phase prompts for building the MVP systematically.

## Prompt Phase 1: Product Foundation

**Prompt:**
Build a production-grade web application scaffold for a VALORANT player improvement platform. Use a modern full-stack TypeScript architecture with a clean folder structure, reusable components, strong typing, and scalable service boundaries. Implement authentication, onboarding, user profiles, and a dashboard shell. The onboarding flow should collect region, rank band, preferred role, preferred agents, language, and weekly goals. Use Postgres with a clear Prisma schema. Include protected routes, validation, error handling, loading states, and seed data for local development. Prioritize maintainability and clean abstractions over speed hacks.

## Prompt Phase 2: Riot Account Integration Abstraction

**Prompt:**
Design and implement a game account integration layer for the VALORANT platform that supports an approved Riot connection flow if available and a fallback manual import flow if production access is not yet enabled. The architecture must isolate provider-specific logic behind interfaces so the rest of the product does not depend directly on Riot-specific implementation details. Create entities for linked game accounts, sync state, match imports, and import logs. Add secure token storage patterns, retry-safe background jobs, and audit-friendly logs. Provide mock providers for local development.

## Prompt Phase 3: Match History Dashboard

**Prompt:**
Build the match history dashboard for the VALORANT improvement platform. Show the user’s last 20 matches with filters by map, agent, queue type, date range, and result. Each match card should include timestamp, map, agent, result, scoreline, and performance stats. Add summary widgets for win rate, best/worst maps, best/worst agents, and recent form. The UI should be fast, clean, responsive, and easy to scan. Use server-side data fetching where appropriate, typed APIs, optimistic states only where safe, and reusable chart or stat card components.

## Prompt Phase 4: Analytics Engine

**Prompt:**
Implement a deterministic analytics engine that detects bad maps, weak agents, inconsistent K/D, and poor recent form using explainable rules. Each insight must include a title, evidence, confidence score, and recommended action. Compare player performance to their own rolling baseline rather than a global benchmark. Enforce minimum sample thresholds so the system does not overfit to one or two matches. Expose analytics through a dedicated service layer and typed API contract. Write unit tests for the scoring logic and edge cases.

## Prompt Phase 5: Weekly Focus Plan Generator

**Prompt:**
Build a weekly focus plan generator that transforms analytics insights into a concise, actionable plan. The output should include the top three priorities, one map-specific recommendation, one agent-specific recommendation, one queue strategy recommendation, and a short review checklist. Use deterministic templates first and optionally support a summarization layer that rephrases recommendations into a human coaching tone without inventing unsupported claims. Ensure every recommendation can be traced back to actual user data.

## Prompt Phase 6: Team Finder

**Prompt:**
Build a teammate discovery module for the VALORANT platform. Users should be able to create a team-finder profile and browse compatible players by region, rank band, role, preferred agents, schedule, language, and comms style. Implement compatibility scoring based on complementary roles, rank proximity, and schedule overlap. Add request-to-connect flows, public/private visibility settings, profile validation, and moderation-ready reporting hooks. Keep the MVP lightweight and avoid building a full chat system.

## Prompt Phase 7: Tournament Tool

**Prompt:**
Build a simple tournament management module for the platform focused on small community events. Support tournament creation, participant/team registration, bracket generation for single elimination, match reporting, and bracket display pages. Use a clean relational data model and build the bracket logic in a testable service layer. The UI should allow organizers to manage tournaments without admin complexity. Include status transitions, basic validation, and edge-case handling for late registration and match result corrections.

## Prompt Phase 8: VOD Review Workspace

**Prompt:**
Build a post-game VOD review module where users can create review sessions tied to a match or map, add timestamped annotations, tag mistakes by category, and share notes with teammates. Design the module so it works with uploaded assets or external video links without requiring deep media-processing infrastructure in the MVP. Create a clean annotation timeline UI, note editing, tag filtering, and permissions for owners/collaborators. Ensure the data model is future-ready for automated video analysis extensions.

## Prompt Phase 9: Team Composition Suggestion Lab

**Prompt:**
Build a map-based team composition suggestion tool for VALORANT that helps users plan lineups for practice or team play. Let users select a map and optionally specify available roles, preferred agents, and desired playstyle. Return recommended team comps, alternate picks, role coverage explanation, and warning states when the selected player pool lacks balance. Implement the recommendation logic using a curated knowledge base and explainable rules, not opaque generation. Make the UI interactive and clear enough for amateur teams to use during planning.

## Prompt Phase 10: Production Readiness and QA

**Prompt:**
Refactor the platform for production readiness. Add comprehensive form validation, error boundaries, analytics instrumentation, accessibility improvements, loading and empty states, structured logging, and test coverage for critical flows. Audit for security risks, data privacy boundaries, and service isolation. Improve developer experience with environment validation, seed scripts, fixtures, mock providers, and concise setup documentation. Maintain code quality and avoid premature abstraction where it does not improve clarity.

---

## 21. Master Prompt for End-to-End Build Direction

**Master Prompt:**
Act as a principal full-stack engineer and systems-minded product builder. Build a production-quality MVP for a VALORANT player improvement platform that includes authentication, Riot-account integration abstraction, match history dashboard, pattern detection analytics, weekly focus plan generation, team finder, tournament management, post-game VOD review, and map-based team composition suggestions. Use a scalable TypeScript architecture, clean domain-driven service boundaries, Postgres, Prisma, strong validation, testable business logic, and polished UX. Keep all analysis post-match or planning-oriented, avoid live competitive-integrity violations, and design all recommendation systems to be explainable, deterministic-first, and grounded in available user data. Optimize for maintainability, fast iteration, and safe future expansion.

---

## 22. Launch Recommendation

For launch, the product positioning should be:

**“Your VALORANT improvement operating system.”**

Core message:

* connect your account
* review your last 20 matches
* find what is actually hurting your rank
* get a weekly plan
* build a better team
* review VODs
* test comps by map

---

## 23. Final Recommendation to Founder

If engineering bandwidth is limited, build depth first in this order:

1. login + profile
2. match dashboard
3. analytics
4. weekly focus plan
5. comp lab
6. team finder
7. VOD review
8. tournaments

If you want broader perceived value for launch, keep all modules present but shallow, while making the dashboard and weekly plan extremely strong.
