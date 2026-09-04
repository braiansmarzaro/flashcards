# Quickstart Validation: Local SQLite Study Persistence

## Purpose

Use this guide after implementation to prove the new persistence feature end to end. Invariants are in
[data-model.md](data-model.md); database behavior is in
[persistence.md](contracts/persistence.md); HTTP behavior is in
[study-api.md](contracts/study-api.md). Baseline card and interaction behavior remains governed by
`specs/002-deep-focus-study/`.

## Prerequisites

- Node.js 20 or newer
- npm
- Writable local directory for SQLite; network filesystems are unsupported
- Chromium installed by Playwright
- Repository root `C:\flashcards`

## Install and Configure

```powershell
Set-Location .\frontend
npm install
npx playwright install chromium
$env:FLUXFLASH_DB_PATH = Join-Path $PWD "data/validation.sqlite"
```

Automated tests use a unique temporary database per worker and never open the development database.

## Quality Gates

```powershell
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

All commands exit 0. Repository tests end with successful `PRAGMA integrity_check` and
`PRAGMA foreign_key_check`. Every `it()`/`test()` begins with `expect.hasAssertions()` or
`expect.assertions(n)`.

## Scenario 1: First Use and Restart

1. Start against a nonexistent temporary database.
2. Verify migrations and exactly one pristine bundled dataset copy.
3. Add a learner card containing French diacritics and supported formatting.
4. Rate bundled and learner cards, leave an active session, and stop the Node process.
5. Restart 50 times against the same file and compare IDs, content, progress, queue, timestamps, events,
   and summaries.

Expected: state remains unchanged, no bundled IDs duplicate, Unicode/formatting source round-trips, and
no startup reruns applied migrations.

Covers FR-001 through FR-005, FR-010, FR-015, SC-001, and SC-005.

## Scenario 2: Atomic Rating and Idempotency

1. Start a controlled three-card session.
2. Deliver the same Hard command concurrently twice.
3. Replay it after success, then reuse its command ID with Easy.
4. Inject failures after event insert, queue mutation, progress update, and completion.
5. Repeat equivalent failure injection for undo.

Expected: exact delivery produces one event and one progress update; changed payload conflicts; every
injected failure rolls back event, queue, progress, and completion together; integrity checks pass.

Covers FR-006, FR-007, FR-009, SC-002, and persistence transaction contracts.

## Scenario 3: Review Time and History

1. Use an injected clock and load a never-rated card.
2. Rate Hard, Good, and Easy at known times; undo Easy within five seconds.
3. Query current progress and ordered history at later known times.
4. Restart and repeat queries after moving the host clock backward and forward.

Expected: never-rated time/elapsed are null; event timestamps and order remain fixed; Easy remains as a
reversed event; progress restores Good and its timestamp; elapsed equals non-negative current server
time minus `lastRatedAt` within one second.

Covers FR-004, FR-005, FR-008 through FR-010, FR-018, SC-003, and SC-008.

## Scenario 4: Legacy Import

1. Initialize a pristine database and place a valid baseline version-2 document in browser storage.
2. Import cards, progress, active queue, events, and summaries.
3. Compare IDs/counts and verify the browser key is removed only afterward.
4. Replay the command, interrupt import, inject a transaction failure, and submit malformed/oversized
   documents.
5. Attempt import after creating learner activity in the database.

Expected: successful import preserves all valid values once; exact replay is idempotent; failures change
no rows and retain browser data; an active database conflicts without merging or deleting either source.

Covers FR-011 through FR-014, SC-004, and import contracts.

## Scenario 5: Recovery and Fresh Start

1. Test missing permissions, a locked file, failed migration/checksum, failed integrity check, full disk,
   and write failure using disposable fixtures.
2. Verify the UI reports durable storage unavailable and does not show failed changes as committed.
3. Confirm fresh start, inject backup failure, then allow backup and initialization.

Expected: failures never silently seed or replace data; backup failure cancels reset; successful recovery
retains a recoverable backup and creates exactly one pristine dataset copy.

Covers FR-016, FR-017, SC-005, and SC-007.

## Scenario 6: Performance and Baseline Regression

1. Populate 500 cards and 10,000 events.
2. Measure at least 200 state loads and rating actions.
3. Complete the baseline keyboard, reduced-motion, gesture, undo, Markdown, and 320-pixel journeys.
4. Verify no due-date filtering, interval calculation, or scheduling behavior appears.

Expected: at least 95% of measured actions show success/failure within 500 ms; all baseline behavior is
unchanged; full event history is not returned on ordinary state loads; no scheduler is implemented.

Covers FR-018 through FR-020, SC-006, and baseline regression requirements.
