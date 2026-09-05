# Implementation Plan: Local SQLite Study Persistence

**Branch**: `003-local-sqlite-study` | **Date**: 2026-09-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-local-sqlite-study/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Move bundled and learner-created words, phrases, card progress, sessions, and rating history from the
baseline browser document into one local SQLite database owned by the Next.js Node runtime. Add an
idempotent, copy-then-verify legacy import and transactional rating/undo commands. Retain absolute
server rating timestamps and ordered events so a later feature can implement spaced repetition; do not
select due cards or define scheduling parameters in this feature.

## Technical Context

**Language/Version**: TypeScript 5.x with strict checking; React 19.2; Node.js 20+

**Primary Dependencies**: Next.js 16 App Router and Route Handlers, React 19, `better-sqlite3`, Zod,
Framer Motion 12, Lucide React, `react-markdown`, and `remark-gfm`; no ORM

**Storage**: One server-local SQLite file configured by `FLUXFLASH_DB_PATH`, versioned SQL migrations,
foreign keys, WAL journaling, relational card/session/rating tables, and transactional mutations

**Testing**: Vitest for domain, API, migration, and temporary-file repository tests; React Testing
Library for asynchronous UI behavior; Playwright for import, restart, failure, and study journeys

**Target Platform**: A persistent Node.js 20+ host with a writable local filesystem, accessed through
current evergreen mobile and desktop browsers

**Project Type**: Full-stack Next.js web application with same-origin Route Handlers

**Performance Goals**: Visible collection-load and rating feedback within 500 ms for at least 95% of
actions at 500 cards and 10,000 rating events

**Constraints**: Single learner; local writable non-network filesystem; atomic ratings and undo;
idempotent command IDs; five-second undo; no data loss during import; WCAG 2.2 AA; no scheduling
algorithm, cloud sync, account system, or runtime content fetching

**Scale/Scope**: One installation, one growing collection with no fixed card-count ceiling, one active
session, and at least 10,000 retained events; 500 cards remains the baseline performance benchmark and
baseline routes remain unchanged with one same-origin study API

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Gate

- **Readability and responsibility**: PASS. SQL, HTTP, application orchestration, domain transitions,
  and presentation have separate named owners.
- **Explicit dependencies**: PASS. UI depends on a typed HTTP client, Route Handlers depend on an
  application service and repository, and domain code remains free of React, HTTP, and SQL.
- **Behavior proven by tests**: PASS. The plan requires domain, repository, migration, API, component,
  and browser coverage, including injected transaction failures and process restarts.
- **Simplicity before abstraction**: PASS. Existing Next.js Route Handlers avoid a second backend;
  direct prepared SQL avoids an ORM. Current progress and event history are required now, while
  algorithm-specific scheduling fields are deferred.
- **Experience and data integrity**: PASS. Database transactions own atomicity; copy-then-verify import,
  explicit recovery, keyboard behavior, and responsive feedback preserve learner trust.
- **Quality gates**: PASS. Lint, strict type-check, unit/integration tests, browser tests, and production
  build remain mandatory.

### Post-Design Gate

- **Readability and responsibility**: PASS. The data model and contracts assign one owner to connection
  lifecycle, migrations, repositories, commands, transport, and client reconciliation.
- **Explicit dependencies**: PASS. Browser modules cannot import the native driver; only server modules
  know the database path, pragmas, migrations, statements, and transactions.
- **Behavior proven by tests**: PASS. Quickstart scenarios prove initialization, migration, import,
  timestamps, elapsed-time projection, idempotency, rollback, restart retention, and recovery.
- **Simplicity before abstraction**: PASS. Research rejects a separate service, ORM, browser SQLite,
  stale elapsed-duration storage, and premature scheduler fields.
- **Experience and data integrity**: PASS. Authoritative mutation responses, server time, backups, and
  recoverable failures prevent partial or falsely durable UI state.
- **Quality gates**: PASS. No exceptions or unresolved clarifications remain.

## Project Structure

### Documentation (this feature)

```text
specs/003-local-sqlite-study/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   ├── persistence.md   # SQLite lifecycle and transaction contract
│   └── study-api.md     # Same-origin HTTP contract
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
frontend/
├── app/
│   ├── api/study/        # Node-runtime Route Handlers
│   ├── components/       # Existing presentation and interaction components
│   ├── lib/
│   │   ├── domain/       # Framework-free card/session transitions
│   │   ├── persistence/  # Typed browser API client and legacy importer
│   │   └── server/       # SQLite connection, migrations, repository, and services
│   ├── study/            # Asynchronous study orchestration
│   └── page.tsx          # Asynchronous collection orchestration
├── tests/
│   ├── integration/      # API, repository, component, and migration behavior
│   └── unit/             # Pure domain and mapping behavior
└── e2e/                  # Import, persistence, failure, and study journeys
```

**Structure Decision**: Keep one deployable Next.js application. Add same-origin Route Handlers under
`app/api/study` and server-only SQLite modules under `app/lib/server`; do not populate the empty root
`backend/` with a second runtime. Browser persistence becomes an asynchronous API client plus a narrow
legacy importer. Tests use a unique temporary database per repository test.

## Complexity Tracking

No constitution violations require justification.
