# Quickstart: Local Spaced Repetition Validation

## Prerequisites

- Node.js 20 or newer
- npm dependencies installed in `frontend/`
- Chromium installed for Playwright
- A writable local path for a disposable SQLite database

```powershell
Set-Location frontend
npm install
npx playwright install chromium
$env:FLUXFLASH_DB_PATH = Join-Path $PWD "data/spaced-repetition-validation.sqlite"
```

Delete only the disposable validation database and its WAL/SHM companions before a clean first-use
run. Do not point these scenarios at a personal study database.

## Automated Gates

```powershell
npm run lint
npm run typecheck
npm run test:dataset
npm run test
npm run test:e2e
npm run build
```

Every test body must begin with `expect.hasAssertions()` or an exact `expect.assertions(n)`. The
feature-specific suite must cover the model in [data-model.md](data-model.md) and HTTP behavior in
[contracts/study-api.md](contracts/study-api.md).

## Scenario 1: Gradual First Study

1. Start from a clean disposable database and open the collection.
2. Confirm the browser time zone initializes and the daily new-card limit is 10.
3. Confirm the collection distinguishes due reviews from available New cards.
4. Start study and inspect the retained session snapshot.
5. Complete all cards with Good or Easy and restart the application.

**Expected**: At most 10 unseen cards enter the first session; each is introduced exactly once; the
completed cards retain validated future schedules; restart does not grant another same-day allowance.

## Scenario 2: Due Boundary and Priority

1. Use the fixed-clock repository fixture with overdue, exactly-due, one-millisecond-future, and New
   cards.
2. Start a session with a remaining New allowance of two.

**Expected**: Overdue and exactly-due reviews appear first in due-time/card-ID order, the future card is
absent, exactly two New cards follow in creation-time/card-ID order, and exact command replay returns
the same snapshot without new introduction rows.

## Scenario 3: Rating Progression

1. Review equivalent New cards at one fixed time with Hard, Good, and Easy.
2. Complete the Hard card with Good when it returns in the queue.
3. Advance the clock to immediately before and exactly at each resulting due time.

**Expected**: Hard maps to failed recall and returns uniquely in the session; Good and Easy leave the
queue; Easy is later than Good for equivalent history; eligibility changes only at the exact due
instant; all retained application ratings remain `hard`, `good`, or `easy`.

## Scenario 4: Exact Undo and Failure Atomicity

1. Capture a card's schedule and active queue.
2. Rate it, then undo within five seconds.
3. Repeat with failure injection after event, queue, schedule, and completion writes.
4. Repeat after the undo deadline.

**Expected**: Eligible undo restores byte-equivalent prior schedule values with queue, progress, and
summary; each injected failure preserves the full prior state; expired undo changes nothing.

## Scenario 5: Migration and Reconstruction

1. Open a fixture containing unreviewed cards, effective historical ratings, reversed ratings, and
   provisional scheduler state.
2. Trigger the feature migration, close the process, and reopen it 50 times.
3. Corrupt one copied scheduler JSON value in a disposable fixture and reload.

**Expected**: Unreviewed cards become New; effective events rebuild deterministic `fsrs-6-v1`
schedules in event order; reversed events are ignored; original events remain unchanged; repeated
startup is idempotent; invalid state reconstructs transactionally or shows recovery without partial
mutation.

## Scenario 6: Local-Day Limits

1. Set the time zone to a zone with daylight-saving transitions and the limit to two.
2. Introduce two cards before local midnight, restart, and attempt another session.
3. Advance across local midnight and start again.
4. Repeat around both daylight-saving transition directions.

**Expected**: Restart does not reset the allowance; a new allowance begins at local calendar midnight;
each card has one introduction record; daylight-saving changes neither duplicate nor skip a local day.

## Scenario 7: Learner Experience and Accessibility

1. At desktop and 320-pixel width, complete a scheduled session using only the keyboard.
2. Repeat with reduced motion and vibration unavailable.
3. Change the daily limit to 0 and 100 and inspect the caught-up state after review.

**Expected**: Due, New, and next-review information remains readable; controls retain visible focus and
semantic names; schedule outcomes match pointer use; reduced motion changes presentation only; the
caught-up view identifies the next review or accurately states that none is scheduled.

## Scenario 8: Performance

1. Seed a disposable database with 500 cards and 10,000 effective/reversed events.
2. Measure 200 mixed state loads, session starts, ratings, and undo operations.
3. Confirm query plans use the due-time and daily-introduction indexes.

**Expected**: At least 95% of measured actions show visible success or failure within 500 ms, no normal
request replays complete history, and database integrity and foreign-key checks pass afterward.
