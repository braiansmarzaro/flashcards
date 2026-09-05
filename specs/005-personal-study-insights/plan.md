# Implementation Plan: Personal Study Insights

**Branch**: `005-personal-study-insights` | **Date**: 2026-09-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-personal-study-insights/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a read-only personal insights page for trailing 7/30-day activity, retention trend, difficult
cards, and current 7/30-day review workload. Extend the existing repository/service/Route Handler
boundary with one snapshot query: SQLite returns effective rating events, card prompts, and current
schedules inside a read transaction; pure domain projection maps UTC instants into validated browser
IANA local-date buckets using one authoritative server time. The browser receives a typed snapshot and
renders accessible text-first summaries and lightweight charts without persisted aggregates or a new
charting dependency.

## Technical Context

**Language/Version**: TypeScript 5.x with strict checking; React 19.2; Node.js 20+

**Primary Dependencies**: Next.js 16 App Router and Route Handlers, React 19, `better-sqlite3`, Zod,
Lucide React; existing Framer Motion styling only where reduced-motion behavior is already supported;
no analytics, date-time, ORM, or charting dependency

**Storage**: Existing server-local SQLite `rating_events`, `cards`, and `card_progress` tables; no new
tables, migrations, materialized aggregates, telemetry, or browser persistence

**Testing**: Vitest for pure date-window/projection unit tests and temporary-SQLite repository/API
integration tests; React Testing Library for loading, empty, error, keyboard, and accessible-value
behavior; Playwright for collection-to-insights, responsive, and persistence read-only journeys

**Target Platform**: A persistent Node.js 20+ host with a writable local filesystem, accessed through
current evergreen mobile and desktop browsers with IANA time-zone support

**Project Type**: Full-stack Next.js web application with same-origin Route Handlers

**Performance Goals**: At 500 cards and 10,000 retained rating events, at least 95% of insight views
display complete values within 500 ms on the supported local device set

**Constraints**: Single learner and installation; read-only calculations; one authoritative server
instant per response; browser IANA time zone validated at the server boundary; effective events only;
WCAG 2.2 AA; 320 px layout; reduced motion; no streaks, goals, comparisons, telemetry, generated
advice, export, account, cloud service, or runtime content service

**Scale/Scope**: One new `/insights` page, one `GET /api/study/insights` endpoint, one read repository
operation, activity/retention arrays of 30 dates, at most 10 difficult cards, one 30-date workload
array, 500-card and 10,000-event baseline

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Gate

- **Readability and responsibility**: PASS. Date-window and metric definitions live in one pure domain
  projection; SQL retrieval, HTTP validation, browser fetching, and presentation remain separate.
- **Explicit dependencies**: PASS. UI depends on a typed API client; the Route Handler depends on the
  study service; only the repository knows SQLite; domain projection knows neither HTTP nor SQL.
- **Behavior proven by tests**: PASS. The plan requires deterministic boundary, DST, undo, ranking,
  repository, API, component-accessibility, and end-to-end read-only coverage.
- **Simplicity before abstraction**: PASS. Existing retained facts are projected on demand. No schema,
  cache, analytics framework, chart library, background job, or second backend is introduced.
- **Experience and data integrity**: PASS. A read transaction provides a consistent snapshot; the GET
  path performs no writes; text equivalents, empty/error states, keyboard access, and narrow layouts
  preserve understandable access.
- **Quality gates**: PASS. Lint, strict type-check, focused and full tests, Playwright, and production
  build remain mandatory. No exception is requested.

### Post-Design Gate

- **Readability and responsibility**: PASS. The data model and contracts define one owner for raw
  insight facts, time-zone projection, transport validation, and presentation.
- **Explicit dependencies**: PASS. Browser code supplies only a time-zone identifier; server time and
  retained SQLite facts remain authoritative, and native database code cannot enter the client bundle.
- **Behavior proven by tests**: PASS. Quickstart scenarios cover local window edges, DST, reversed
  events, zero-attempt retention, sparse/tied difficulty, due boundaries, read consistency, and UI.
- **Simplicity before abstraction**: PASS. A bounded in-memory projection over at most 10,000 events
  is preferred to persisted aggregates and can be replaced later only if measured performance demands it.
- **Experience and data integrity**: PASS. The contract distinguishes empty categories from storage
  failure and exposes text values for every visual mark without changing study data.
- **Quality gates**: PASS. No constitution violations or unresolved clarifications remain.

## Project Structure

### Documentation (this feature)

```text
specs/005-personal-study-insights/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── insights-api.md  # Read-only snapshot HTTP contract
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
frontend/
├── app/
│   ├── api/study/insights/    # Node-runtime read-only Route Handler
│   ├── components/            # Shared loading/recovery and focused insight presentation
│   ├── insights/              # Personal insights page and client orchestration
│   ├── lib/
│   │   ├── domain/            # Pure insight windows, bucketing, rates, and ranking
│   │   ├── persistence/       # Zod response schema, types, and browser API client
│   │   └── server/            # Existing service and SQLite repository read boundary
│   └── page.tsx               # Collection entry point linking to insights
├── tests/
│   ├── integration/           # Repository, API, page, and accessibility behavior
│   └── unit/                  # Pure projection and time-zone boundary behavior
└── e2e/                       # Personal insight and read-only persistence journeys
```

**Structure Decision**: Keep the existing single deployable Next.js application. Add the read endpoint
inside the current study API, reusable metric projection in the framework-free domain layer, typed
transport in persistence, and a route-local insights experience. The empty root `backend/` remains
unused because the current Node runtime already owns SQLite and same-origin APIs.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations require justification.
