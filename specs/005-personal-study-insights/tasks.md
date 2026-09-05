---

description: "Implementation tasks for personal study insights"
---

# Tasks: Personal Study Insights

**Input**: Design documents from `/specs/005-personal-study-insights/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/insights-api.md](contracts/insights-api.md),
[quickstart.md](quickstart.md)

**Tests**: Required by the project constitution for every behavior change. Write each listed test first,
confirm it fails for the intended missing behavior, then implement. Every `test()`/`it()` block starts
with `expect.hasAssertions()` or `expect.assertions(n)`.

**Organization**: Tasks are grouped by user story so each insight can be implemented and validated as a
coherent increment. Shared read consistency, time-zone handling, types, and transport validation are
foundational because all stories use them.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel with other marked tasks after its prerequisites are complete because it
  changes a different file and does not depend on unfinished output
- **[Story]**: Maps the task to US1, US2, or US3 from [spec.md](spec.md)
- Every task names the exact file or files it changes

## Phase 1: Setup (Shared Test Infrastructure)

**Purpose**: Establish deterministic insight fixtures without changing production behavior.

- [ ] T001 Add reusable effective/reversed rating, card schedule, controlled-clock, and time-zone fixture builders in `frontend/tests/fixtures/personal-insights.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish the shared read-only data, time, type, and transport boundaries required by every
insight section.

**CRITICAL**: No user story work begins until this phase passes its focused tests.

- [ ] T002 [P] Add failing tests for IANA validation, local date keys, trailing/future date sequences, exact boundaries, and DST-short/long days in `frontend/tests/unit/insight-time.test.ts`
- [ ] T003 Implement validated IANA time-zone handling and pure local-date window helpers using `Intl.DateTimeFormat` in `frontend/app/lib/domain/insight-time.ts`
- [ ] T004 Define `PersonalInsightFacts`, snapshot, activity, retention, difficult-card, and workload types without persistence dependencies in `frontend/app/lib/domain/personal-insights.ts`
- [ ] T005 Extend the read-only repository contract with one consistent personal-insight facts operation in `frontend/app/lib/server/study-repository.ts`
- [ ] T006 Add a single SQLite read transaction that loads effective rating facts, prompt-only card facts, and current non-null schedules without writes in `frontend/app/lib/server/study-repository-sqlite.ts`
- [ ] T007 Expose the repository insight operation through the existing application boundary in `frontend/app/lib/server/study-service.ts`
- [ ] T008 [P] Add the complete Zod snapshot schema and a time-zone-encoded uncached GET client in `frontend/app/lib/persistence/personal-insights-api.ts`

**Checkpoint**: Shared source facts are read consistently, date windows are deterministic, and browser
code has a typed transport boundary. No metric projection or UI is implemented yet.

---

## Phase 3: User Story 1 - Understand Recent Study Activity (Priority: P1) MVP

**Goal**: Show zero-filled daily activity and totals for the inclusive trailing 7 and 30 local calendar
days, excluding every reversed rating.

**Independent Test**: Seed effective and reversed ratings immediately before, at, and after controlled
7/30-day and DST boundaries; request and render insights; verify the 30 daily counts, both totals, active
day counts, and no-activity state without implementing retention, difficulty, or workload presentation.

### Tests for User Story 1

- [ ] T009 [P] [US1] Add failing unit cases for zero-filled 30-day activity, 7/30 totals, active-day counts, boundary inclusion, and reversed-event exclusion in `frontend/tests/unit/personal-insights.test.ts`
- [ ] T010 [P] [US1] Add failing repository/API cases for authoritative `generatedAt`, echoed time zone, invalid-zone rejection before reads, effective activity, and zero database writes in `frontend/tests/integration/personal-insights-api.test.ts`
- [ ] T011 [P] [US1] Add failing loading, populated activity, zero-activity, keyboard, and error-state component cases in `frontend/tests/integration/personal-insights-page.test.tsx`

### Implementation for User Story 1

- [ ] T012 [P] [US1] Implement activity bucketing and 7/30-day summaries over effective events in `frontend/app/lib/domain/activity-insights.ts`
- [ ] T013 [US1] Compose authoritative insight context and activity output in the study service while preserving a read-only repository call in `frontend/app/lib/server/study-service.ts`
- [ ] T014 [US1] Implement validated `GET /api/study/insights?timeZone=...` with the existing safe error envelope in `frontend/app/api/study/insights/route.ts`
- [ ] T015 [P] [US1] Build text-first 7/30 totals and a fixed-size accessible 30-day activity visualization with empty-state semantics in `frontend/app/components/ActivityInsights.tsx`
- [ ] T016 [US1] Create the `/insights` loading/ready/unavailable page orchestration and integrate `ActivityInsights` in `frontend/app/insights/page.tsx`
- [ ] T017 [US1] Add a keyboard-accessible personal-insights navigation control to the collection header in `frontend/app/page.tsx`

**Checkpoint**: User Story 1 is usable end to end as the MVP and passes T009-T011 independently.

---

## Phase 4: User Story 2 - Interpret Retention and Difficult Cards (Priority: P2)

**Goal**: Add transparent 7/30-day and daily retention plus a deterministic top-ten difficult-card list
based on effective lifetime history.

**Independent Test**: Seed controlled Hard, Good, Easy, reversed, sparse, and tied card histories; verify
nullable zero-attempt rates, displayed attempt counts, three-attempt qualification, deterministic
ranking, prompt-only output, and independent empty states.

### Tests for User Story 2

- [ ] T018 [P] [US2] Add failing retention formula, nullable zero-attempt, daily trend, reversed-event, qualification, top-ten, and tie-break cases in `frontend/tests/unit/personal-insights.test.ts`
- [ ] T019 [P] [US2] Add failing SQLite and API cases for effective lifetime card grouping, prompt-only serialization, retention summaries, stable ranking, and refresh after rating/undo in `frontend/tests/integration/sqlite-personal-insights.test.ts` and `frontend/tests/integration/personal-insights-api.test.ts`
- [ ] T020 [P] [US2] Add failing retention text/visual equivalence, insufficient-data, difficult-card ordering, and answer-concealment cases in `frontend/tests/integration/personal-insights-page.test.tsx`

### Implementation for User Story 2

- [ ] T021 [P] [US2] Implement successful/attempt counts, nullable rates, 7/30 summaries, and 30 daily retention points in `frontend/app/lib/domain/retention-insights.ts`
- [ ] T022 [P] [US2] Implement three-attempt qualification, Hard-share ranking, latest-Hard/card-ID tie breaks, top-ten limiting, and prompt-only projection in `frontend/app/lib/domain/difficult-card-insights.ts`
- [ ] T023 [US2] Add retention and difficult-card projection to the authoritative snapshot composition in `frontend/app/lib/server/study-service.ts`
- [ ] T024 [P] [US2] Build accessible retention summaries/trend with explicit attempt counts and null-rate treatment in `frontend/app/components/RetentionInsights.tsx`
- [ ] T025 [P] [US2] Build the prompt-only difficult-card list with attempts, Hard counts/shares, stable keys, and insufficient-data state in `frontend/app/components/DifficultCards.tsx`
- [ ] T026 [US2] Integrate retention and difficult-card sections without changing the activity increment in `frontend/app/insights/page.tsx`

**Checkpoint**: User Stories 1 and 2 both work; US2 passes T018-T020 with workload still independently absent.

---

## Phase 5: User Story 3 - Anticipate Review Workload (Priority: P3)

**Goal**: Show overdue, due-today, next-7-day, next-30-day, and 30 daily workload values from current
scheduled due times without predicting hypothetical reviews.

**Independent Test**: Seed unseen, overdue, exact-now, later-today, and future schedules around local-day
and DST boundaries; verify each scheduled card has one date bucket, the intended overdue/today overlap,
all horizon totals, the no-workload state, and zero retained writes.

### Tests for User Story 3

- [ ] T027 [P] [US3] Add failing exact-now overdue, unseen exclusion, local date bucket, 7/30 horizon, DST, and intentional overdue/today overlap cases in `frontend/tests/unit/personal-insights.test.ts`
- [ ] T028 [P] [US3] Add failing SQLite/API cases for current non-null schedules, one bucket per card, horizon totals, stable refresh, and unchanged rating/schedule/session rows in `frontend/tests/integration/sqlite-personal-insights.test.ts` and `frontend/tests/integration/personal-insights-api.test.ts`
- [ ] T029 [P] [US3] Add failing workload summary, daily text-equivalent, no-schedule state, keyboard, and narrow-layout cases in `frontend/tests/integration/personal-insights-page.test.tsx`

### Implementation for User Story 3

- [ ] T030 [P] [US3] Implement absolute overdue checks, local due-date bucketing, unseen exclusion, and today/7/30 totals in `frontend/app/lib/domain/workload-insights.ts`
- [ ] T031 [US3] Add workload projection to the authoritative snapshot composition in `frontend/app/lib/server/study-service.ts`
- [ ] T032 [P] [US3] Build accessible workload totals and fixed-size 30-day daily visualization with no-schedule semantics in `frontend/app/components/ReviewWorkload.tsx`
- [ ] T033 [US3] Integrate workload into the existing insights page without changing activity, retention, or difficulty behavior in `frontend/app/insights/page.tsx`

**Checkpoint**: All three user stories work independently against their focused fixtures and together in
one read-consistent snapshot.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Prove the complete experience, performance target, accessibility, and read-only guarantee.

- [ ] T034 [P] Add cross-section WCAG 2.2 AA coverage for headings, landmarks, focus order, text equivalents, contrast states, 320 px layout, and reduced motion in `frontend/tests/integration/personal-insights-accessibility.test.tsx`
- [ ] T035 [P] Add the collection-to-insights, rating/undo refresh, active-session preservation, mobile/desktop, and retained-row invariance journey in `frontend/e2e/personal-insights.spec.ts`
- [ ] T036 [P] Add a 500-card/10,000-event snapshot benchmark that enforces the 500 ms target and verifies bounded response shapes in `frontend/e2e/personal-insights-performance.spec.ts`
- [ ] T037 Run every command and manual contract check in `specs/005-personal-study-insights/quickstart.md` and record outcomes, environment, timings, and any approved exceptions in `specs/005-personal-study-insights/validation.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on T001 and blocks every user story.
- **Phase 3 (US1)**: Depends on Phase 2 and delivers the suggested MVP.
- **Phase 4 (US2)**: Depends on the shared snapshot/page shell from US1; its domain and component work
  remains independently testable with controlled facts.
- **Phase 5 (US3)**: Depends on the shared snapshot/page shell from US1 but not on US2 metric logic.
- **Phase 6 (Polish)**: Depends on all user stories selected for release.

### User Story Dependency Graph

```mermaid
graph LR
    Setup[Phase 1 Setup] --> Foundation[Phase 2 Foundation]
    Foundation --> US1[US1 Activity MVP]
    US1 --> US2[US2 Retention and Difficulty]
    US1 --> US3[US3 Workload]
    US2 --> Polish[Phase 6 Polish]
    US3 --> Polish
```

US2 and US3 may proceed in parallel after US1 because they use separate domain and presentation files;
coordinate their small additions to `study-service.ts` and `insights/page.tsx` sequentially.

### Within Each User Story

1. Write the listed tests and confirm they fail for the intended missing behavior.
2. Implement pure domain projection before service composition.
3. Extend service/API output before page integration.
4. Implement presentation and empty/error states.
5. Run the story's focused tests at its checkpoint.

## Parallel Opportunities

### User Story 1

```text
T009 unit activity tests || T010 API tests || T011 page tests
T012 activity projection || T015 ActivityInsights component
```

### User Story 2

```text
T018 domain tests || T019 persistence/API tests || T020 page tests
T021 retention projection || T022 difficulty projection
T024 RetentionInsights component || T025 DifficultCards component
```

### User Story 3

```text
T027 domain tests || T028 persistence/API tests || T029 page tests
T030 workload projection || T032 ReviewWorkload component
```

### Cross-Cutting

```text
T034 accessibility coverage || T035 end-to-end journey || T036 performance benchmark
```

## Implementation Strategy

### MVP First: User Story 1

1. Complete T001-T008 for deterministic shared boundaries.
2. Complete T009-T017 in test-first order.
3. Run the US1 focused tests and manually verify 7/30-day activity at `/insights`.
4. Stop here for a deployable activity-only MVP if scope or time requires it.

### Incremental Delivery

1. Deliver Setup + Foundation.
2. Deliver US1 activity and validate it independently.
3. Add US2 retention/difficulty without changing activity semantics.
4. Add US3 workload without changing historical metrics.
5. Complete accessibility, browser, performance, and full quality gates.

### Parallel Team Strategy

1. One developer completes the shared foundation.
2. After US1 establishes the route/page shell, US2 and US3 domain, tests, and components proceed in
   parallel in separate files.
3. Serialize edits to `frontend/app/lib/server/study-service.ts` and `frontend/app/insights/page.tsx`.
4. Run all focused tests after each integration, then execute Phase 6 together.

## Notes

- No task adds a database migration, persisted aggregate, chart library, analytics service, telemetry,
  account, streak, goal, comparison, notification, generated advice, or export.
- Treat `generatedAt` as authoritative and use the validated browser IANA zone only for civil-date mapping.
- Never expose card answers through difficult-card responses or error details.
- Commit after each task or coherent test/implementation pair; do not mark a story complete until its
  independent checkpoint passes.
