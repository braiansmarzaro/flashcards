---
description: "Executable task list for Local Spaced Repetition"
---

# Tasks: Local Spaced Repetition

**Input**: Design documents from `/specs/004-local-spaced-repetition/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by the project constitution, feature success criteria, and API contract. Write each
story's tests first and confirm they fail for the intended missing behavior before implementation.
Every `it()` or `test()` body MUST begin with `expect.hasAssertions()` or an exact
`expect.assertions(n)`.

**Organization**: Tasks are grouped by user story so each increment is independently implementable and
testable. Setup and Foundational phases contain only shared prerequisites.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it touches different files and has no dependency on incomplete work.
- **[Story]**: Maps the task to US1, US2, or US3 from spec.md.
- Every task includes an exact repository-relative file path.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the proven scheduler dependency and prepare deterministic feature fixtures.

- [X] T001 Add pinned `ts-fsrs` 5.4.2 dependency and lockfile entries in `frontend/package.json` and `frontend/package-lock.json`
- [X] T002 [P] Extend fixed-clock, time-zone, and deterministic schedule builders in `frontend/tests/fixtures/study-runtime.ts`
- [X] T003 [P] Extend temporary SQLite fixtures with due-state, preference, introduction, and corrupt-schedule helpers in `frontend/tests/fixtures/sqlite.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish shared schedule, preference, persistence, and contract types before story behavior.

**CRITICAL**: No user story implementation begins until this phase is complete.

- [X] T004 Replace provisional adaptive schedule types with validated FSRS card-state, learner-facing schedule, preference, and introduction types in `frontend/app/lib/domain/spaced-repetition.ts` and `frontend/app/lib/persistence/types.ts`
- [X] T005 [P] Add strict Zod schemas for FSRS state, due summaries, preference initialization/update, and display-safe schedule responses in `frontend/app/lib/persistence/study-api-schema.ts`
- [X] T006 [P] Extend mutation command, repository operation, and service result contracts for preference initialization/update and scheduled state in `frontend/app/lib/server/study-repository.ts`
- [X] T007 Add ordered preference and daily-introduction tables, constraints, and indexes in `frontend/app/lib/server/migrations/004-local-spaced-repetition.sql`
- [X] T008 Register migration 004 and its immutable checksum lifecycle in `frontend/app/lib/server/database.ts`
- [X] T009 Extend typed scheduling and no-cards-due error mapping without exposing internal state in `frontend/app/lib/server/study-errors.ts` and `frontend/app/api/study/http.ts`
- [X] T010 Extend browser API request/response parsing and authoritative reconciliation types in `frontend/app/lib/persistence/study-api-client.ts`

**Checkpoint**: Shared types, migration, validation, errors, and API boundaries are ready for tests-first story work.

---

## Phase 3: User Story 1 - Review the Right Cards Today (Priority: P1) MVP

**Goal**: Select only due reviews, apply trustworthy FSRS transitions, preserve Hard requeue behavior,
and show the next scheduled review after the learner catches up.

**Independent Test**: At fixed times, start with New, overdue, exactly-due, and future cards; rate with
Hard, Good, and Easy; restart at due boundaries; verify due-only selection, deterministic ordering,
unique Hard requeue, persisted schedules, and caught-up next-review state.

### Tests for User Story 1

- [X] T011 [P] [US1] Write failing adapter tests for New/Learning/Review/Relearning transitions, Hard-to-Again mapping, Good/Easy intervals, exact boundaries, invalid state, and deterministic configuration in `frontend/tests/unit/spaced-repetition.test.ts`
- [X] T012 [P] [US1] Write failing repository tests for due-only selection, due/card-ID ordering, future exclusion, Hard uniqueness, atomic schedule writes, retries, restart, and next-review projection in `frontend/tests/integration/sqlite-study-repository.test.ts`
- [X] T013 [P] [US1] Write failing API contract tests for due summaries, scheduled session creation, rating transitions, `NO_CARDS_DUE`, safe errors, and authoritative responses in `frontend/tests/integration/study-api-routes.test.ts`
- [X] T014 [P] [US1] Write failing component tests for due counts, session start, caught-up state, next-review time, and asynchronous failure recovery in `frontend/tests/integration/sqlite-study-flow.test.tsx`
- [X] T015 [P] [US1] Write the failing due/future selection, Hard-Good-Easy progression, reload, and caught-up browser journey in `frontend/e2e/spaced-repetition.spec.ts`

### Implementation for User Story 1

- [X] T016 [US1] Implement the pinned `fsrs-6-v1` adapter with 0.90 retention, deterministic no-fuzz configuration, validated conversions, and Hard-to-Again mapping in `frontend/app/lib/domain/spaced-repetition.ts`
- [X] T017 [US1] Implement indexed due-review selection, deterministic ordering, state projections, and earliest future review lookup in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T018 [US1] Integrate FSRS schedule transitions and exact schedule before-values into the existing atomic rating, queue, completion, and command-ledger transaction in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T019 [US1] Expose due summaries, scheduled session outcomes, and display-safe rating results through application orchestration in `frontend/app/lib/server/study-service.ts`
- [X] T020 [US1] Update state, session, and rating Route Handlers for scheduled success and `NO_CARDS_DUE` responses in `frontend/app/api/study/state/route.ts`, `frontend/app/api/study/sessions/route.ts`, and `frontend/app/api/study/sessions/[sessionId]/ratings/route.ts`
- [X] T021 [US1] Replace ambiguous due-card client state with due-review, available-New, session-count, and next-review projections in `frontend/app/lib/persistence/study-api-client.ts` and `frontend/app/study/useStudySession.ts`
- [X] T022 [US1] Render due workload on the collection and a next-review caught-up state without exposing scheduler internals in `frontend/app/page.tsx` and `frontend/app/study/page.tsx`
- [X] T023 [US1] Run the focused adapter, repository, API, component, and Playwright checks and resolve only US1 regressions in `frontend/tests/unit/spaced-repetition.test.ts`, `frontend/tests/integration/sqlite-study-repository.test.ts`, `frontend/tests/integration/study-api-routes.test.ts`, `frontend/tests/integration/sqlite-study-flow.test.tsx`, and `frontend/e2e/spaced-repetition.spec.ts`

**Checkpoint**: Due-based FSRS review works independently with deterministic selection, persisted transitions, and caught-up guidance.

---

## Phase 4: User Story 2 - Introduce New Material Gradually (Priority: P2)

**Goal**: Introduce at most the learner's remaining daily allowance of unseen cards after all due
reviews, with an adjustable local limit that survives restart and local-day changes.

**Independent Test**: With more unseen cards than allowed, start sessions before and after local
midnight in a daylight-saving time zone, update the limit, and verify due-first ordering, one-time
introductions, restart retention, and unchanged active sessions.

### Tests for User Story 2

- [X] T024 [P] [US2] Write failing local-day tests for validated IANA zones, midnight boundaries, both daylight-saving transitions, and invalid zones in `frontend/tests/unit/local-study-day.test.ts`
- [X] T025 [P] [US2] Write failing repository tests for default limit 10, boundaries 0/100, due-first selection, remaining allowance, one-time introductions, replay, restart, and stable active sessions in `frontend/tests/integration/sqlite-daily-introductions.test.ts`
- [X] T026 [P] [US2] Write failing API contract tests for preference initialization/update, idempotency, validation, authoritative state, and active-session stability in `frontend/tests/integration/study-preferences-api.test.ts`
- [X] T027 [P] [US2] Write failing component tests for time-zone initialization, accessible limit controls, pending/error states, and due/New workload labels in `frontend/tests/integration/study-preferences.test.tsx`
- [X] T028 [P] [US2] Write the failing daily-limit, restart, next-local-day, and due-before-New browser journey in `frontend/e2e/daily-introductions.spec.ts`

### Implementation for User Story 2

- [X] T029 [P] [US2] Implement IANA validation and deterministic local-date derivation in `frontend/app/lib/server/local-study-day.ts`
- [X] T030 [US2] Implement singleton study preferences, remaining daily allowance, deterministic New selection, and one-time introduction persistence in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T031 [US2] Commit session snapshot, queue, and Daily Introduction rows atomically while preserving exact command replay in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T032 [US2] Add preference initialization/update orchestration and validated authoritative outcomes in `frontend/app/lib/server/study-service.ts`
- [X] T033 [US2] Implement Node-runtime preference initialization and update handlers in `frontend/app/api/study/preferences/initialize/route.ts` and `frontend/app/api/study/preferences/route.ts`
- [X] T034 [US2] Add idempotent browser preference initialization/update methods in `frontend/app/lib/persistence/study-api-client.ts`
- [X] T035 [P] [US2] Build the accessible daily-new-card numeric setting with 0–100 validation and pending/error feedback in `frontend/app/components/StudyPreferences.tsx`
- [X] T036 [US2] Integrate browser time-zone initialization, due/New summaries, and the preference control without mutating active sessions in `frontend/app/page.tsx`
- [X] T037 [US2] Run the focused local-day, repository, API, component, and Playwright checks and resolve only US2 regressions in `frontend/tests/unit/local-study-day.test.ts`, `frontend/tests/integration/sqlite-daily-introductions.test.ts`, `frontend/tests/integration/study-preferences-api.test.ts`, `frontend/tests/integration/study-preferences.test.tsx`, and `frontend/e2e/daily-introductions.spec.ts`

**Checkpoint**: Daily New-card pacing works independently across settings, restarts, local midnight, and daylight-saving changes.

---

## Phase 5: User Story 3 - Trust and Understand the Schedule (Priority: P3)

**Goal**: Explain next reviews, restore exact schedules on undo, and safely reconstruct or upgrade
scheduler projections from immutable effective history.

**Independent Test**: Rate and undo active/completing cards, inspect next-review feedback, migrate
pre-scheduling and corrupt-state fixtures repeatedly, and verify exact restoration, unchanged event
history, deterministic reconstruction, safe recovery, and version identity.

### Tests for User Story 3

- [X] T038 [P] [US3] Write failing migration tests for schema checksum, 50 idempotent starts, New initialization, effective-event replay, reversed-event exclusion, version identity, and rollback in `frontend/tests/integration/sqlite-migrations.test.ts`
- [X] T039 [P] [US3] Write failing history/recovery tests for unsupported or malformed schedule state, deterministic reconstruction, unchanged events, exact active/completed undo, and injected failures in `frontend/tests/integration/sqlite-review-history.test.ts`
- [X] T040 [P] [US3] Write failing undo and recovery API tests for exact prior schedule restoration, deadline behavior, safe `SCHEDULE_UNAVAILABLE`, and authoritative state in `frontend/tests/integration/study-undo-api.test.ts`
- [X] T041 [P] [US3] Write failing component tests for understandable relative/calendar next-review feedback, clock correction, undo restoration, and unavailable scheduling state in `frontend/tests/integration/schedule-feedback.test.tsx`
- [X] T042 [P] [US3] Write the failing migration, corrupt-state recovery, next-review feedback, completion undo, and restart browser journey in `frontend/e2e/schedule-recovery.spec.ts`

### Implementation for User Story 3

- [X] T043 [US3] Implement transactional `fsrs-6-v1` reconstruction from ordered non-reversed rating history with New fallback and strict result validation in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T044 [US3] Make scheduler reconciliation version-aware, idempotent after interruption, and non-mutating on validation failure in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T045 [US3] Restore exact persisted due time, scheduler ID/state, progress, queue, and completion status during undo in `frontend/app/lib/server/study-repository-sqlite.ts`
- [X] T046 [US3] Preserve schedule projections and preference/introductory state through legacy import and backed-up fresh start in `frontend/app/lib/server/study-repository-sqlite.ts` and `frontend/app/lib/server/database-recovery.ts`
- [X] T047 [US3] Return safe scheduling recovery outcomes and display-ready next-review values through `frontend/app/lib/server/study-service.ts` and `frontend/app/api/study/sessions/[sessionId]/undo/route.ts`
- [X] T048 [P] [US3] Implement accessible relative/calendar next-review formatting with server-time correction in `frontend/app/components/NextReviewFeedback.tsx`
- [X] T049 [US3] Integrate post-rating, caught-up, undo-restored, and recovery feedback into `frontend/app/study/useStudySession.ts`, `frontend/app/study/page.tsx`, and `frontend/app/components/SessionComplete.tsx`
- [X] T050 [US3] Run the focused migration, history, undo API, feedback, and Playwright checks and resolve only US3 regressions in `frontend/tests/integration/sqlite-migrations.test.ts`, `frontend/tests/integration/sqlite-review-history.test.ts`, `frontend/tests/integration/study-undo-api.test.ts`, `frontend/tests/integration/schedule-feedback.test.tsx`, and `frontend/e2e/schedule-recovery.spec.ts`

**Checkpoint**: Scheduling is understandable, exactly undoable, versioned, reconstructible, and safely recoverable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Prove performance, accessibility, boundary safety, documentation, and complete feature quality.

- [X] T051 [P] Extend 500-card/10,000-event measurements with indexed due selection, daily allowance, rating, undo, and no-history-replay assertions in `frontend/e2e/sqlite-performance.spec.ts`
- [X] T052 [P] Extend keyboard, reduced-motion, 320-pixel, and non-haptic scheduled-session coverage in `frontend/tests/integration/study-accessibility.test.tsx` and `frontend/e2e/study-accessibility.spec.ts`
- [X] T053 [P] Extend browser-bundle boundary checks to prevent SQLite and raw scheduler persistence modules from entering client bundles in `frontend/tests/integration/server-boundary.test.ts`
- [X] T054 [P] Document FSRS behavior, Hard-to-Again semantics, daily New limits, local time zone, migration, and recovery in `frontend/README.md`
- [X] T055 Record all automated and manual quickstart outcomes, performance measurements, and unresolved evidence in `specs/004-local-spaced-repetition/validation.md`
- [X] T056 Run lint, strict typecheck, dataset tests, all unit/integration tests, Playwright, production build, integrity checks, and every scenario in `specs/004-local-spaced-repetition/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately.
- **Foundational (Phase 2)**: Depends on Setup and blocks every user story.
- **User Story 1 (Phase 3)**: Depends on Foundational and delivers the due-review MVP.
- **User Story 2 (Phase 4)**: Depends on Foundational and US1 session selection so New cards can be appended after due reviews.
- **User Story 3 (Phase 5)**: Depends on US1 persisted transitions; migration reconstruction may proceed alongside US2 after the shared migration is stable.
- **Polish (Phase 6)**: Depends on all selected stories.

### User Story Dependency Graph

```mermaid
flowchart LR
    S[Setup] --> F[Foundation]
    F --> U1[US1 Due Review MVP]
    U1 --> U2[US2 Daily New Cards]
    U1 --> U3[US3 Trust and Recovery]
    U2 --> P[Polish]
    U3 --> P
```

### Within Each User Story

1. Write all story tests and confirm they fail for the expected missing behavior.
2. Implement pure domain/time policy before repository behavior.
3. Implement repository transactions before service and Route Handler changes.
4. Update the typed browser client before components and page orchestration.
5. Run the focused story checks before starting a dependent story.
6. Serialize edits to `study-repository-sqlite.ts`, `study-service.ts`, `study-api-client.ts`, and shared pages.

### Parallel Opportunities

- T002 and T003 can run in parallel after T001 starts.
- T005 and T006 can run in parallel after T004; T009 can proceed alongside T007-T008.
- T011-T015 can run in parallel as the failing US1 test batch.
- T024-T028 can run in parallel as the failing US2 test batch.
- T029 and T035 can run in parallel after US2 tests are red.
- T038-T042 can run in parallel as the failing US3 test batch.
- T048 can run alongside T043-T047 because it consumes the documented display contract.
- T051-T054 can run in parallel after all selected stories are green.

## Parallel Example: User Story 1

```text
Task T011: FSRS adapter and rating-mapping tests in frontend/tests/unit/spaced-repetition.test.ts
Task T012: Due-selection and atomic rating tests in frontend/tests/integration/sqlite-study-repository.test.ts
Task T013: Scheduled API contract tests in frontend/tests/integration/study-api-routes.test.ts
Task T014: Due/caught-up component tests in frontend/tests/integration/sqlite-study-flow.test.tsx
Task T015: End-to-end scheduled review in frontend/e2e/spaced-repetition.spec.ts
```

## Parallel Example: User Story 2

```text
Task T024: IANA local-day unit tests in frontend/tests/unit/local-study-day.test.ts
Task T025: Daily introduction repository tests in frontend/tests/integration/sqlite-daily-introductions.test.ts
Task T026: Preference API contract tests in frontend/tests/integration/study-preferences-api.test.ts
Task T027: Preference component tests in frontend/tests/integration/study-preferences.test.tsx
Task T028: Daily-limit browser journey in frontend/e2e/daily-introductions.spec.ts
```

## Parallel Example: User Story 3

```text
Task T038: Versioned migration tests in frontend/tests/integration/sqlite-migrations.test.ts
Task T039: Reconstruction and exact-undo tests in frontend/tests/integration/sqlite-review-history.test.ts
Task T040: Undo/recovery API tests in frontend/tests/integration/study-undo-api.test.ts
Task T041: Next-review feedback tests in frontend/tests/integration/schedule-feedback.test.tsx
Task T042: Recovery and migration browser journey in frontend/e2e/schedule-recovery.spec.ts
```

## Implementation Strategy

### MVP First: User Story 1

1. Complete Setup and Foundational phases.
2. Write and observe failures for T011-T015.
3. Implement T016-T022 in dependency order.
4. Run T023 and every US1 quickstart scenario.
5. Stop and validate due-only FSRS review independently before adding pacing or migration polish.

### Incremental Delivery

1. **Foundation**: Pinned scheduler, validated types, migration, errors, and typed boundaries.
2. **US1 MVP**: Due-only deterministic sessions and persisted FSRS transitions.
3. **US2**: Local-day New-card pacing and learner preference.
4. **US3**: Exact schedule undo, versioned reconstruction, and understandable feedback.
5. **Polish**: Accessibility, performance, bundle safety, docs, and full gates.

### Team Coordination

- One owner controls migration files and `study-repository-sqlite.ts` changes.
- Tests and components marked [P] can proceed against the documented contracts.
- US2 UI work and US3 reconstruction work may proceed in parallel after US1, but shared service/client/page edits must be serialized.

## Notes

- `[P]` denotes different files and no dependency on incomplete behavior at that point.
- Story labels provide traceability; Setup, Foundational, and Polish tasks intentionally have none.
- Raw FSRS state stays server-side and is always validated before use.
- Do not add parameter training, a fourth rating, study-ahead, analytics, notifications, accounts, sync, tagging, or card management.
- Do not commit or create a branch unless explicitly requested.
