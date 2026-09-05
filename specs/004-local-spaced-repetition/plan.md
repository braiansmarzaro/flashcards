# Implementation Plan: Local Spaced Repetition

**Branch**: `004-local-spaced-repetition` | **Date**: 2026-09-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-local-spaced-repetition/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Turn retained local rating history into due-based personal study with gradual introduction of unseen
cards. Replace the provisional adaptive scheduler with a `ts-fsrs` adapter behind the existing domain
port, persist validated FSRS state and exact undo before-values in SQLite, and select immutable session
snapshots from due reviews plus the learner's remaining daily new-card allowance. Keep all scheduling
server-local, deterministic, atomic, and reconstructible from effective rating history.

## Technical Context

**Language/Version**: TypeScript 5.x with strict checking; React 19.2; Node.js 20+

**Primary Dependencies**: Next.js 16 App Router and Route Handlers, React 19, `better-sqlite3` 13,
Zod 4, `ts-fsrs` 5.4.2, Framer Motion 12, and Lucide React; no ORM or optimizer binding

**Storage**: Existing server-local SQLite database with a new ordered migration for study preferences
and daily introductions; existing indexed due time, scheduler ID/state, rating-event before-values,
schema checksums, and transactional mutation ledger remain authoritative

**Testing**: Vitest for scheduler adapter, time-zone boundaries, migration, repository, and API tests;
React Testing Library for settings and schedule feedback; Playwright for due selection, restart, undo,
accessibility, and performance journeys

**Target Platform**: Persistent Node.js 20+ local host with a writable local filesystem, accessed by
current evergreen mobile and desktop browsers

**Project Type**: Full-stack Next.js web application with same-origin Route Handlers

**Performance Goals**: At least 95% of session starts and rating actions show feedback within 500 ms
at 500 cards and 10,000 retained rating events; due selection uses indexed current projections rather
than replaying complete history during ordinary requests

**Constraints**: Single learner and active session; local/offline runtime; exact five-second undo;
atomic and idempotent mutations; deterministic schedules and tests; WCAG 2.2 AA; no accounts, sync,
notifications, social features, generated content, study-ahead, analytics, or card-management expansion

**Scale/Scope**: One installation, one collection, one preference record, one schedule per card, up to
100 newly introduced cards per local day, at least 500 cards and 10,000 retained rating events

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Gate

- **Readability and responsibility**: PASS. The scheduler adapter owns external algorithm conversion;
  the repository owns selection and transactions; UI surfaces only learner-facing state.
- **Explicit dependencies**: PASS. `ts-fsrs` is isolated behind the existing framework-free scheduling
  port, and browser modules continue to depend on typed API contracts rather than SQLite or scheduler
  internals.
- **Behavior proven by tests**: PASS. The plan requires fixed-clock domain, repository, migration, API,
  component, and browser checks, including exact boundaries, retries, rollback, and restart.
- **Simplicity before abstraction**: PASS. One established scheduler dependency replaces custom
  algorithm code; existing repository, service, routes, command ledger, and schedule columns are reused.
- **Experience and data integrity**: PASS. Active-session snapshots remain stable, schedule changes join
  the existing rating transaction, and undo restores exact before-values.
- **Quality gates**: PASS. Lint, strict type-check, unit/integration tests, browser tests, and production
  build remain mandatory.

### Post-Design Gate

- **Readability and responsibility**: PASS. The data model assigns distinct ownership to FSRS state,
  learner preferences, daily introductions, session selection, and rating history.
- **Explicit dependencies**: PASS. Contracts expose due summaries and settings without leaking raw
  FSRS state to components; the repository maps validated persisted state through one adapter.
- **Behavior proven by tests**: PASS. Quickstart scenarios cover first scheduling, due boundaries,
  daily limits, restart, undo, migration replay, failure atomicity, accessibility, and scale.
- **Simplicity before abstraction**: PASS. Default FSRS parameters are fixed for v1, parameter training
  is deferred, and only one new settings endpoint and one migration are introduced.
- **Experience and data integrity**: PASS. IANA time-zone validation stabilizes local-day limits;
  immutable event history remains the recovery source; unsupported state fails safely.
- **Quality gates**: PASS. No exceptions or unresolved clarifications remain.

## Project Structure

### Documentation (this feature)

```text
specs/004-local-spaced-repetition/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── study-api.md     # Due-state, settings, session, rating, and undo contract
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
frontend/
├── app/
│   ├── api/study/          # Existing state/session/rating routes plus settings route
│   ├── components/         # Due summary, setting control, and next-review feedback
│   ├── lib/
│   │   ├── domain/         # Scheduler port and ts-fsrs adapter
│   │   ├── persistence/    # Validated browser API schemas and client
│   │   └── server/         # Migration, SQLite repository, service, local-day policy
│   ├── study/              # Scheduled-session orchestration and caught-up state
│   └── page.tsx            # Due/new summary and local preference entry point
├── tests/
│   ├── integration/        # Migration, repository, API, component, and recovery checks
│   └── unit/               # FSRS mapping and local-day boundary behavior
└── e2e/                    # Due sessions, limits, restart, undo, accessibility, performance
```

**Structure Decision**: Keep one deployable Next.js application and extend the established typed
domain → repository → service → Route Handler → browser-client path. Replace the provisional scheduler
implementation in place, retain the server-only SQLite boundary, and do not populate the root
`backend/` directory or create a second runtime.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations require justification.
