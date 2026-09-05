# Tasks: Local SQLite Study Persistence

**Input**: Design documents from `/specs/003-local-sqlite-study/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by the project constitution and feature success criteria. Write each story's tests
first and confirm they fail for the expected missing behavior before implementation.

**Organization**: Tasks are grouped by user story so each persistence increment can be implemented and
validated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it touches different files and has no dependency on an incomplete task
- **[Story]**: Maps work to US1, US2, or US3 from spec.md
- Every task names an exact repository-relative file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the native SQLite dependency and prepare ignored, server-only project surfaces.

- [X] T001 Add `better-sqlite3` and `@types/better-sqlite3` with locked versions in `frontend/package.json` and `frontend/package-lock.json`
- [X] T002 Configure the native database package as server-only in `frontend/next.config.ts`
- [X] T003 Add local database, WAL companion, backup, temporary-test, and environment patterns to `.gitignore`
- [X] T004 Add SQLite server, route, and test-fixture directories with ownership exports in `frontend/app/lib/server/index.ts`, `frontend/app/api/study/route-types.ts`, and `frontend/tests/fixtures/sqlite.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish typed boundaries and deterministic test infrastructure shared by every story.

**CRITICAL**: No user story implementation begins until this phase is complete.

- [X] T005 Extend persisted card, progress, rating-event, session, command, and recovery types in `frontend/app/lib/persistence/types.ts`
- [X] T006 [P] Define Zod request/response schemas for state, card, session, rating, undo, import, and fresh-start operations in `frontend/app/lib/persistence/study-api-schema.ts`
- [X] T007 [P] Define typed repository conflict, validation, migration, integrity, and unavailable errors in `frontend/app/lib/server/study-errors.ts`
- [X] T008 Define the clock and UUID dependency ports used by deterministic transactions in `frontend/app/lib/server/runtime.ts`
- [X] T009 [P] Build unique temporary-file database lifecycle and fault-injection helpers in `frontend/tests/fixtures/sqlite.ts`
- [X] T010 [P] Build fixed-clock and deterministic-ID fixtures in `frontend/tests/fixtures/study-runtime.ts`
- [X] T011 Create the typed SQLite study repository interface and operation inputs/results in `frontend/app/lib/server/study-repository.ts`
- [X] T012 Create shared no-store JSON success/error mapping for study Route Handlers in `frontend/app/api/study/http.ts`

**Checkpoint**: Typed boundaries and deterministic fixtures are ready for tests-first story work.

---

## Phase 3: User Story 1 - Keep Cards and Progress Locally (Priority: P1) MVP

**Goal**: Make SQLite authoritative for bundled/personal cards, current progress, sessions, ratings, and
restart persistence with atomic failure behavior.

**Independent Test**: Initialize a new database, add and rate bundled/personal cards, leave an active
session, close/reopen the database, and verify content, progress, queue, events, and summaries exactly.

### Tests for User Story 1

- [X] T013 [P] [US1] Write failing migration, pragma, checksum, constraint, idempotent seed, and 50-restart tests in `frontend/tests/integration/sqlite-migrations.test.ts`
- [X] T014 [P] [US1] Write failing repository tests for state load, card creation, session start, Hard/Good/Easy, duplicate commands, rollback injection, integrity, and restart retention in `frontend/tests/integration/sqlite-study-repository.test.ts`
- [X] T015 [P] [US1] Write failing contract tests for state, cards, sessions, ratings, validation, conflict, no-store, and safe error responses in `frontend/tests/integration/study-api-routes.test.ts`
- [X] T016 [P] [US1] Write failing component tests for asynchronous collection/session loading, commit locks, authoritative reconciliation, and database-unavailable feedback in `frontend/tests/integration/sqlite-study-flow.test.tsx`
- [X] T017 [P] [US1] Write the failing first-use, card creation, rating, active-session, and process-restart browser journey in `frontend/e2e/sqlite-persistence.spec.ts`

### Implementation for User Story 1

- [X] T018 [US1] Create the initial constrained tables, indexes, migration ledger, metadata, command ledger, and schema checksum in `frontend/app/lib/server/migrations/001-initial.sql`
- [X] T019 [US1] Implement path resolution, parent creation, SQLite version guard, foreign keys, WAL/fallback policy, busy timeout, singleton lifecycle, and transactional migration runner in `frontend/app/lib/server/database.ts`
- [X] T020 [US1] Implement idempotent bundled-dataset seeding and database-row validation/mapping in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T021 [US1] Implement transactional state load, card creation, session start, and Hard/Good/Easy commands with payload fingerprints and injected failures in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T022 [US1] Implement application orchestration and safe typed outcomes for state, card, session, and rating commands in `frontend/app/lib/server/study-service.ts`
- [X] T023 [P] [US1] Implement Node-runtime state and card Route Handlers in `frontend/app/api/study/state/route.ts` and `frontend/app/api/study/cards/route.ts`
- [X] T024 [P] [US1] Implement Node-runtime session and rating Route Handlers in `frontend/app/api/study/sessions/route.ts` and `frontend/app/api/study/sessions/[sessionId]/ratings/route.ts`
- [X] T025 [US1] Replace synchronous document storage with the typed asynchronous fetch client in `frontend/app/lib/persistence/study-api-client.ts`
- [X] T026 [US1] Integrate authoritative API loading, card creation, rating commits, failures, and restart resumption into `frontend/app/page.tsx` and `frontend/app/study/useStudySession.ts`

**Checkpoint**: User Story 1 independently persists the complete current study flow in SQLite.

---

## Phase 4: User Story 2 - Retain Review Timing History (Priority: P2)

**Goal**: Retain ordered server-time rating history, derive elapsed time, and restore effective progress
when undo reverses an event without deleting history.

**Independent Test**: Rate a controlled card at fixed times, undo the latest rating, restart storage,
and verify event order/timestamps, prior effective progress, null never-rated values, and non-negative
elapsed-time projections.

### Tests for User Story 2

- [X] T027 [P] [US2] Write failing fixed-clock repository tests for progress projection, ordered history, elapsed time, reversed events, undo rollback, and restart retention in `frontend/tests/integration/sqlite-review-history.test.ts`
- [X] T028 [P] [US2] Write failing undo contract tests for latest-event eligibility, server deadline, exact replay, stale requests, and authoritative response state in `frontend/tests/integration/study-undo-api.test.ts`
- [X] T029 [P] [US2] Write the failing reload-within-deadline and elapsed-history browser journey in `frontend/e2e/sqlite-review-history.spec.ts`

### Implementation for User Story 2

- [X] T030 [US2] Extend rating/undo transactions to retain before-values, reversal timestamps, effective progress, history ordering, and elapsed projections in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T031 [US2] Add history and undo application operations with server-time eligibility in `frontend/app/lib/server/study-service.ts`
- [X] T032 [US2] Implement the Node-runtime undo Route Handler in `frontend/app/api/study/sessions/[sessionId]/undo/route.ts`
- [X] T033 [US2] Reconcile server time, restored undo windows, and effective card progress in `frontend/app/lib/persistence/study-api-client.ts` and `frontend/app/study/useStudySession.ts`

**Checkpoint**: User Story 2 independently provides scheduling-ready timing history without scheduling cards.

---

## Phase 5: User Story 3 - Preserve Existing Browser Data (Priority: P3)

**Goal**: Copy a valid baseline browser document into a pristine database exactly once, preserve the
source until verification, reject unsafe merges, and support backed-up recovery.

**Independent Test**: Import a valid version-2 document, compare all IDs/content/progress/session data,
retry/interfere with import, and verify source retention on failure plus one-time removal after success.

### Tests for User Story 3

- [X] T034 [P] [US3] Write failing repository tests for complete import preservation, eligibility, exact replay, conflict, rollback, checksum, and completion metadata in `frontend/tests/integration/sqlite-legacy-import.test.ts`
- [X] T035 [P] [US3] Write failing API tests for legacy import size/shape validation, safe conflicts, fresh-start confirmation, backup failure, and recovery outcomes in `frontend/tests/integration/study-import-api.test.ts`
- [X] T036 [P] [US3] Write failing component tests for copy-then-verify, retry, conflict, source retention/removal, and recovery messaging in `frontend/tests/integration/storage-migration-flow.test.tsx`
- [X] T037 [P] [US3] Write the failing successful, interrupted, conflicting, and backed-up recovery browser journeys in `frontend/e2e/sqlite-migration.spec.ts`

### Implementation for User Story 3

- [X] T038 [US3] Implement pristine-database eligibility and transactional baseline version-2 document import in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T039 [US3] Implement integrity-gated database/WAL backup and confirmed pristine reinitialization in `frontend/app/lib/server/database-recovery.ts`
- [X] T040 [US3] Add legacy import and fresh-start orchestration with safe recovery outcomes in `frontend/app/lib/server/study-service.ts`
- [X] T041 [P] [US3] Implement the Node-runtime legacy import Route Handler in `frontend/app/api/study/imports/legacy/route.ts`
- [X] T042 [P] [US3] Implement the Node-runtime recovery-only fresh-start Route Handler in `frontend/app/api/study/fresh-start/route.ts`
- [X] T043 [US3] Implement browser-key validation, stable import commands, response verification, and remove-after-success behavior in `frontend/app/lib/persistence/legacy-study-import.ts`
- [X] T044 [US3] Integrate migration progress, retry/conflict, database recovery, and durable-failure states into `frontend/app/page.tsx` and `frontend/app/components/StorageRecovery.tsx`

**Checkpoint**: All three user stories are independently functional and the SQLite database is sole authority after verified migration.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Prove failure handling, performance, baseline compatibility, documentation, and full quality gates.

- [X] T045 [P] Add the cross-operation open/lock/full-disk/migration/integrity/write failure matrix in `frontend/tests/integration/sqlite-recovery.test.ts`
- [X] T046 [P] Add 500-card/10,000-event load and 200-action latency measurements in `frontend/e2e/sqlite-performance.spec.ts`
- [X] T047 [P] Add browser-bundle regression coverage preventing native driver/server imports in `frontend/tests/integration/server-boundary.test.ts`
- [X] T048 Run and record unchanged keyboard, reduced-motion, gesture, Markdown, undo, and 320-pixel baseline coverage in `specs/003-local-sqlite-study/validation.md`
- [X] T049 Document `FLUXFLASH_DB_PATH`, local-filesystem/WAL requirements, backup location, migration behavior, and recovery commands in `frontend/README.md`
- [X] T050 Run lint, strict typecheck, unit/integration tests, Playwright, production build, integrity checks, and all scenarios from `specs/003-local-sqlite-study/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately.
- **Foundational (Phase 2)**: Depends on Setup and blocks all stories.
- **User Story 1 (Phase 3)**: Depends on Foundational and establishes the SQLite authority used by later stories.
- **User Story 2 (Phase 4)**: Depends on Foundational and the US1 rating transaction/repository implementation.
- **User Story 3 (Phase 5)**: Depends on Foundational and the US1 database initialization/repository implementation; it does not require US2 UI work.
- **Polish (Phase 6)**: Depends on all selected stories.

### User Story Dependency Graph

```mermaid
graph LR
    F[Setup + Foundation] --> U1[US1 Durable SQLite State]
    U1 --> U2[US2 Timing History]
    U1 --> U3[US3 Legacy Migration]
    U2 --> P[Polish and Full Validation]
    U3 --> P
```

### Within Each User Story

- Write all story tests and confirm expected failure before implementation.
- Schema/types precede repository behavior; repository precedes service; service precedes routes/client integration.
- Exact-replay, conflict, rollback, and restart checks pass before the story checkpoint.
- Tasks sharing `study-repository-sqlite.ts`, `study-service.ts`, `study-api-client.ts`, or `useStudySession.ts` run sequentially.

### Parallel Opportunities

- T006-T007 and T009-T010 can run in parallel after their preceding shared types are available.
- T013-T017 can run in parallel as the failing US1 test batch.
- T023-T024 can run in parallel after T022.
- T027-T029 can run in parallel as the failing US2 test batch.
- T034-T037 can run in parallel as the failing US3 test batch.
- T041-T042 can run in parallel after T040.
- T045-T047 can run in parallel after all stories.
- After US1, US2 and US3 may proceed in parallel if separate owners coordinate shared repository/service files sequentially.

---

## Parallel Example: User Story 1

```text
Task T013: Migration, constraint, seed, and restart tests in frontend/tests/integration/sqlite-migrations.test.ts
Task T014: Repository atomicity and restart tests in frontend/tests/integration/sqlite-study-repository.test.ts
Task T015: State/card/session/rating API tests in frontend/tests/integration/study-api-routes.test.ts
Task T016: Asynchronous UI persistence tests in frontend/tests/integration/sqlite-study-flow.test.tsx
Task T017: Browser persistence journey in frontend/e2e/sqlite-persistence.spec.ts
```

## Parallel Example: User Story 2

```text
Task T027: Fixed-clock progress/history tests in frontend/tests/integration/sqlite-review-history.test.ts
Task T028: Undo API contract tests in frontend/tests/integration/study-undo-api.test.ts
Task T029: Reload and elapsed-history browser journey in frontend/e2e/sqlite-review-history.spec.ts
```

## Parallel Example: User Story 3

```text
Task T034: Repository import tests in frontend/tests/integration/sqlite-legacy-import.test.ts
Task T035: Import/recovery API tests in frontend/tests/integration/study-import-api.test.ts
Task T036: Migration component tests in frontend/tests/integration/storage-migration-flow.test.tsx
Task T037: Migration and recovery browser journeys in frontend/e2e/sqlite-migration.spec.ts
```

---

## Implementation Strategy

### MVP First: User Story 1

1. Complete Setup and Foundational phases.
2. Write and observe failures for T013-T017.
3. Implement T018-T026 in dependency order.
4. Run the US1 integration and browser tests plus integrity checks.
5. Stop and validate durable cards/progress independently before adding history/import behavior.

### Incremental Delivery

1. **Foundation**: Native dependency, typed boundaries, deterministic fixtures.
2. **US1 MVP**: SQLite becomes authoritative for current card/session/progress behavior.
3. **US2**: Ordered timing history and reversible effective progress become scheduling-ready.
4. **US3**: Existing browser data migrates safely and recovery gains backups.
5. **Polish**: Failure matrix, performance envelope, baseline regressions, docs, and full gates.

### Team Coordination

- One owner controls schema and `study-repository-sqlite.ts` changes.
- API route, component, and browser-test tasks marked [P] can proceed with mocked typed boundaries.
- US2 and US3 test design can proceed after Foundation, but their repository edits serialize after US1.

## Notes

- Every test body starts with `expect.hasAssertions()` or an exact `expect.assertions(n)` guard.
- `[P]` denotes different files and no dependency on incomplete behavior at that point.
- Story labels provide traceability to the specification; Setup, Foundational, and Polish tasks have none.
- No task adds due dates, intervals, ease factors, stability, difficulty, or a scheduling algorithm.
- Do not commit or create a branch as part of task execution unless explicitly requested.

## Phase 7: Convergence

- [X] T051 CRITICAL Remove premature spaced-repetition abstractions, schema fields, and persisted algorithm state from `frontend/app/lib/domain/spaced-repetition.ts`, `frontend/app/lib/server/migrations/003-spaced-repetition.sql`, and `frontend/app/lib/server/study-repository-sqlite.ts` per Constitution IV (contradicts)
- [X] T052 Restore all-card session selection and unchanged Hard/Good/Easy/undo behavior without due filtering or future interval calculation, replacing scheduling assertions with non-scheduling regression coverage in `frontend/tests/integration/sqlite-study-repository.test.ts` and `frontend/tests/unit/spaced-repetition.test.ts` per FR-019 (contradicts)
- [X] T053 Preserve learner-removed bundled content across ordinary startup and dataset synchronization, with restart regression coverage in `frontend/app/lib/server/study-repository-sqlite.ts` and `frontend/tests/integration/sqlite-study-repository.test.ts` per spec: bundled-update edge case (contradicts)
- [X] T054 Re-run the full quality gates after convergence remediation and record accurate implementation scope and test totals in `specs/003-local-sqlite-study/validation.md` per plan: quality gates (partial)
