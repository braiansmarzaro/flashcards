---
description: "Executable task list for FluxFlash Deep Focus Study"
---

# Tasks: FluxFlash Deep Focus Study

**Input**: Design documents from `/specs/002-deep-focus-study/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by the project constitution. Write each listed test before its corresponding implementation and confirm it fails for the expected reason. Every `it()` or `test()` body MUST begin with `expect.hasAssertions()` or `expect.assertions(n)`.

**Organization**: Tasks are grouped by user story so each increment remains independently testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel after phase prerequisites because it touches different files and has no dependency on another incomplete task in the same parallel group.
- **[Story]**: Maps work to US1, US2, US3, or US4 from spec.md.
- Every task includes an exact repository-relative file path.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare focused dataset test execution and reusable version-2 fixtures.

- [X] T001 Add a `test:dataset` Vitest script targeting the static dataset contract in `frontend/package.json`
- [X] T002 [P] Replace generic card builders with version-1 and version-2 document, word-card, correction-card, source, and dataset builders in `frontend/tests/fixtures/study.ts`
- [X] T003 [P] Add balanced A1-C2 valid and invariant-breaking dataset fixtures in `frontend/tests/fixtures/dataset.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish the validated static dataset and version-2 persistence boundary required by every user story.

**Critical**: No user story implementation begins until this phase is complete.

- [X] T004 Write failing contract tests for dataset totals, per-level balance, card kinds, deterministic IDs, correction review, source resolution, HTTPS links, license metadata, and path-specific issues in `frontend/tests/unit/dataset.test.ts`
- [X] T005 Define CEFR, source-attribution, discriminated bundled-card, dataset-release, and validation-result types in `frontend/app/lib/dataset/types.ts`
- [X] T006 Implement deterministic dataset validation for all release, content, review, balance, and provenance invariants in `frontend/app/lib/dataset/validate-dataset.ts`
- [X] T007 Add the pinned Wiktionary/Kaikki snapshot metadata, CC BY-SA 4.0 notice, modification statement, and source records in `frontend/app/lib/dataset/sources.ts`
- [X] T008 [P] Curate and review at least 10 A1 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-a1.ts`
- [X] T009 [P] Curate and review at least 10 A2 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-a2.ts`
- [X] T010 [P] Curate and review at least 10 B1 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-b1.ts`
- [X] T011 [P] Curate and review at least 10 B2 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-b2.ts`
- [X] T012 [P] Curate and review at least 10 C1 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-c1.ts`
- [X] T013 [P] Curate and review at least 10 C2 cards with stable IDs and resolvable source references in `frontend/app/lib/dataset/cards-c2.ts`
- [X] T014 Assemble, validate, and export the immutable current dataset release without runtime network access in `frontend/app/lib/dataset/index.ts`
- [X] T015 Write failing version-2 schema and version-1 migration tests for discriminated cards, CEFR/origin/source invariants, preserved learner state, null seed version, and no dataset injection in `frontend/tests/unit/study-schema.test.ts`
- [X] T016 Implement strict version-2 Zod schemas, cross-entity validation, and validated version-1-to-version-2 migration in `frontend/app/lib/persistence/study-schema.ts`
- [X] T017 Write failing persistence contract tests for first-use initialization, 50 idempotent reloads, migration without seeding, whole-document saves, and pristine confirmed reset in `frontend/tests/integration/study-storage.test.ts`
- [X] T018 Extend typed load, save, migration, unavailable, and clear-and-initialize outcomes for schema version 2 in `frontend/app/lib/persistence/types.ts`
- [X] T019 Implement version-2 load/migrate/save and dataset-backed first-use and confirmed-reset operations without ordinary-load reconciliation in `frontend/app/lib/persistence/study-storage.ts`

**Checkpoint**: The offline dataset validates, version-1 learner data migrates unchanged, and storage can initialize exactly one pristine version-2 dataset copy.

---

## Phase 3: User Story 1 - Complete a Focused Study Session (Priority: P1) MVP

**Goal**: Study mixed word and correction cards across all CEFR levels without metadata changing queue, rating, progress, mastery, or completion behavior.

**Independent Test**: Start with a mixed-level three-card version-2 fixture; reveal each card type; rate Hard, Good, Easy, then Good; verify queue uniqueness and final Hard 1, Good 2, Easy 1, mastered 1.

### Tests for User Story 1

- [X] T020 [P] [US1] Write failing unit tests proving structured card projection and CEFR-neutral start, reveal, Hard, Good, Easy, progress, duplicate-input, and completion transitions in `frontend/tests/unit/study-session.test.ts`
- [X] T021 [P] [US1] Write failing integration tests for word and correction fronts/backs, kind labels, CEFR labels on both sides, secondary-card semantics, and unchanged rating outcomes in `frontend/tests/integration/study-flow.test.tsx`
- [X] T022 [P] [US1] Write a failing mixed-kind, mixed-level rating and summary browser journey in `frontend/e2e/study-session.spec.ts`

### Implementation for User Story 1

- [X] T023 [US1] Extend card projections and framework-free session inputs for discriminated version-2 cards while keeping transitions card-kind and CEFR agnostic in `frontend/app/lib/domain/cards.ts` and `frontend/app/lib/domain/study-session.ts`
- [X] T024 [P] [US1] Render structured correction answers, French side names, text card-kind labels, and display-only CEFR metadata in `frontend/app/components/Flashcard.tsx`
- [X] T025 [US1] Adapt session orchestration to version-2 documents and atomic whole-document rating commits in `frontend/app/study/useStudySession.ts`
- [X] T026 [US1] Compose loading, active mixed-card stack, persistence failure, and completion states from the version-2 session hook in `frontend/app/study/page.tsx`
- [X] T027 [US1] Run the US1 unit, integration, and Playwright checks and resolve only focused-session regressions in `frontend/tests/unit/study-session.test.ts`, `frontend/tests/integration/study-flow.test.tsx`, and `frontend/e2e/study-session.spec.ts`

**Checkpoint**: User Story 1 passes independently and is the recommended MVP increment.

## Phase 4: User Story 2 - Create and Keep Study Cards (Priority: P2)

**Goal**: Seed curated French cards once, create learner cards, safely render both card kinds, preserve state across reload, recover through confirmed reset, and disclose dataset provenance offline.

**Independent Test**: Open with empty storage, verify one 60-card balanced seed, add `œuvre` with a French explanation, reload repeatedly, study a correction card, inspect sources offline, then confirm a fresh start restores exactly one pristine dataset copy.

### Tests for User Story 2

- [X] T028 [P] [US2] Write failing card-domain tests for learner-origin word creation, null CEFR, empty sources, Unicode preservation, validation errors, lengths, and 500-card capacity in `frontend/tests/unit/cards.test.ts`
- [X] T029 [P] [US2] Write failing collection tests for first-use seed counts, Quick Add focus and validation, reload preservation, recovery messaging, and confirmed pristine reset in `frontend/tests/integration/card-collection.test.tsx`
- [X] T030 [P] [US2] Write failing renderer tests for structured correction output, supported Markdown, and disabled raw HTML, scripts, frames, links, images, and external loads in `frontend/tests/integration/markdown-renderer.test.tsx`
- [X] T031 [P] [US2] Write failing Sources & Licenses route tests for dataset version, attribution, HTTPS source/license links, snapshot date, and modification status in `frontend/tests/integration/sources-page.test.tsx`
- [X] T032 [P] [US2] Write failing first-use, 50-reload, learner-card persistence, corrupt-data, unsupported-version, migration, offline-sources, and fresh-start browser scenarios in `frontend/e2e/card-persistence.spec.ts`

### Implementation for User Story 2

- [X] T033 [US2] Implement learner-origin word-card creation against the version-2 card union without invented CEFR or sources in `frontend/app/lib/domain/cards.ts`
- [X] T034 [P] [US2] Update French authoring labels, side-specific validation, focus restoration, and Unicode-safe values for version-2 creation in `frontend/app/components/QuickAddForm.tsx`
- [X] T035 [P] [US2] Render the supported Markdown subset for projected word and correction content without active or external content in `frontend/app/components/MarkdownRenderer.tsx`
- [X] T036 [P] [US2] Update recovery and temporary-mode states so fresh start requires confirmation and restores the pristine dataset in `frontend/app/components/StorageRecovery.tsx`
- [X] T037 [US2] Compose first-use seeding, retained version-2 collection state, Quick Add, recovery, temporary mode, and sources navigation in `frontend/app/page.tsx`
- [X] T038 [P] [US2] Implement the static offline dataset attribution view in `frontend/app/sources/page.tsx`
- [X] T039 [US2] Remove the legacy sample-card initialization path after all callers use the bundled dataset in `frontend/app/lib/sample-cards.ts`
- [X] T040 [US2] Run the US2 unit, integration, and Playwright checks and resolve only creation, retention, recovery, dataset, and provenance regressions in `frontend/tests/unit/cards.test.ts`, `frontend/tests/integration/card-collection.test.tsx`, and `frontend/e2e/card-persistence.spec.ts`

**Checkpoint**: User Story 2 independently seeds, creates, retains, recovers, and attributes French cards.

## Phase 5: User Story 3 - Recover from a Mistaken Rating (Priority: P3)

**Goal**: Preserve exact five-second undo semantics after the version-2 card and persistence migration.

**Independent Test**: Rate a bundled correction card Easy, undo before expiry, verify mastery, queue, events, progress, and totals restore, then prove expiry, replacement rating, and reload close the window.

### Tests for User Story 3

- [X] T041 [P] [US3] Write failing version-2 undo regression tests for correction-card mastery restoration, reversed events, expiry, repeated undo, non-latest undo, and reload normalization in `frontend/tests/unit/study-undo.test.ts`
- [X] T042 [P] [US3] Write failing integration tests for atomic undo saves, failed-save retention, replacement rating, countdown, and Ctrl/Cmd+Z in `frontend/tests/integration/study-undo.test.tsx`
- [X] T043 [P] [US3] Extend the five-second and reload browser journey to a bundled version-2 card in `frontend/e2e/study-undo.spec.ts`

### Implementation for User Story 3

- [X] T044 [US3] Adapt undo snapshots and Easy mastery reversal to the version-2 card union without altering event projection in `frontend/app/lib/domain/study-session.ts`
- [X] T045 [US3] Persist version-2 undo commits atomically and preserve the original deadline on save failure in `frontend/app/study/useStudySession.ts`

**Checkpoint**: User Story 3 restores the exact prior version-2 committed state and cannot reverse stale work.

## Phase 6: User Story 4 - Study with Accessible Controls (Priority: P4)

**Goal**: Keep both card kinds and CEFR metadata understandable with keyboard, assistive technology, reduced motion, no haptics, long content, and a 320-pixel viewport.

**Independent Test**: At 320 pixels with reduced motion and vibration unavailable, complete a mixed-card session by keyboard and verify focus, announcements, labels, scrolling, and identical summary data.

### Tests for User Story 4

- [X] T046 [P] [US4] Write failing accessibility tests for kind/CEFR text, unique active controls, focus transitions, live statuses, shortcut suppression, reduced motion, and haptic failure in `frontend/tests/integration/study-accessibility.test.tsx`
- [X] T047 [P] [US4] Write a failing keyboard-only mixed-card journey with reduced motion, long correction text, and a 320-pixel viewport in `frontend/e2e/study-accessibility.spec.ts`

### Implementation for User Story 4

- [X] T048 [P] [US4] Keep haptics guarded and map reduced-motion behavior to immediate or opacity-only feedback in `frontend/app/lib/browser-feedback.ts`
- [X] T049 [P] [US4] Add semantic names, non-color metadata cues, live announcements, predictable focus, and editable-field shortcut guards in `frontend/app/components/Flashcard.tsx`, `frontend/app/components/ControlDock.tsx`, and `frontend/app/study/page.tsx`
- [X] T050 [US4] Constrain correction text, code blocks, unbroken words, metadata labels, and primary controls at 320 pixels in `frontend/app/globals.css`
- [X] T051 [US4] Run the US4 integration and Playwright checks and resolve only accessibility, reduced-motion, and responsive regressions in `frontend/tests/integration/study-accessibility.test.tsx` and `frontend/e2e/study-accessibility.spec.ts`

**Checkpoint**: User Story 4 has keyboard and reduced-motion parity with no reliance on color or haptics.

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Audit the dataset release and prove the complete contract and merge gates.

- [X] T052 [P] Add a 500-card initialization and 200-action browser performance check with at least 95% feedback under 500 ms in `frontend/e2e/study-performance.spec.ts`
- [X] T053 [P] Record per-card editorial review, CEFR assignment basis, source resolution, quotation exclusion, and CC BY-SA adaptation checks in `specs/002-deep-focus-study/dataset-review.md`
- [X] T054 [P] Update local setup, dataset validation, offline behavior, and Sources & Licenses guidance in `frontend/README.md`
- [X] T055 [P] Record the SC-001 and SC-006 participant protocol and evidence fields without unnecessary personal data in `specs/002-deep-focus-study/usability-evidence.md`
- [X] T056 Run lint, strict type-check, dataset tests, all unit/integration tests, Playwright, production build, and every quickstart scenario, then record results in `specs/002-deep-focus-study/validation.md`

## Dependencies & Execution Order

### Phase Dependencies

### User Story Dependency Graph

```mermaid
flowchart LR
    Setup[Phase 1 Setup] --> Foundation[Phase 2 Dataset and V2 Foundation]
    Foundation --> US1[US1 Focused Session MVP]
    Foundation --> US2[US2 Create and Keep Cards]
    US1 --> US3[US3 Undo Rating]
    US1 --> US4[US4 Accessible Controls]
    US1 --> Polish[Phase 7 Polish]
    US2 --> Polish
    US3 --> Polish
    US4 --> Polish
```

### Within Each User Story

1. Write assertion-guarded tests and confirm they fail for the intended missing behavior.
2. Implement framework-free models and transitions before browser orchestration.
3. Implement components and route composition against the contracts.
4. Run that story's focused unit, integration, and browser checks before dependent work.

## Parallel Execution Examples

### Foundational

After T007, curate T008 through T013 in parallel, then assemble and validate them in T014. Schema work T015-T016 can proceed alongside dataset curation; storage contract work T017-T019 follows both outputs.

### User Story 1

After T019, write T020 through T022 in parallel. Implement T023, then run T024 alongside T025 before composing T026 and validating T027.

### User Story 2

After T019, write T028 through T032 in parallel. After T033, implement T034 through T036 and T038 in parallel, then compose T037, remove the legacy source in T039, and validate T040.

### User Story 3

After US1, write T041 through T043 in parallel. Complete domain reversal T044 before orchestration T045.

### User Story 4

After US1, write T046 and T047 in parallel. Implement T048 and T049 in parallel before responsive styling T050 and focused validation T051.

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational phases.
2. Complete US1 and run its independent tests.
3. Demonstrate one complete mixed-kind, mixed-level seeded-card session before expanding scope.

### Incremental Delivery

1. Add US2 for one-time seeding, learner creation, retention, recovery, and attribution.
2. Add US3 for trustworthy five-second mistake recovery on version-2 cards.
3. Add US4 for complete keyboard, reduced-motion, and narrow-viewport parity.
4. Finish dataset review, performance evidence, human-study protocol, and all merge gates.

### Quality Discipline

- Keep tests red until the corresponding behavior is implemented, then refactor only while green.
- Do not bypass the typed persistence adapter or place domain transitions in components.
- Keep CEFR informational and correction content structured and reviewed.
- Do not proceed past a checkpoint with skipped story tests or unexplained constitution violations.
