# Quickstart Validation: FluxFlash Deep Focus Study

## Purpose

Use this guide after implementation to prove the French word explanation session end to end. Domain
invariants are specified in [data-model.md](data-model.md); static content rules are defined in
[dataset.md](contracts/dataset.md); learner interactions and retained-data behavior are defined in
[study-ui.md](contracts/study-ui.md) and [persistence.md](contracts/persistence.md).

## Prerequisites

- Node.js 20 or newer
- npm
- A current Chromium browser installed by Playwright
- Repository root: `C:\flashcards`

## Install

```powershell
Set-Location .\frontend
npm install
npx playwright install chromium
```

## Automated Quality Gates

Run from `frontend/`:

```powershell
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Expected outcome: every command exits with code 0. Unit and integration tests report no skipped tests
for the domain reducer, persistence boundary, or primary study interactions. Browser tests retain their
artifacts only on failure.

Every `it()` or `test()` block begins with `expect.hasAssertions()` or `expect.assertions(n)`.

## Development Server

```powershell
npm run dev
```

Open the URL printed by the development server. Use a clean browser context for each scenario group so
retained state does not leak between tests.

## Scenario 1: Dataset Validation and First Use

1. Run the dataset contract tests without network access.
2. Verify at least 60 unique bundled cards exist, including at least 10 at each A1-C2 level and both
   card kinds.
3. Verify every card source resolves to the provenance manifest and every correction card is reviewed.
4. Open the application in a browser context with no retained study data.
5. Reload 50 times and inspect the retained card IDs.

Expected outcomes:

- Dataset validation reports no balance, content, review, provenance, license, or attribution issues.
- First use creates exactly one pristine dataset copy and every ordinary reload preserves the same IDs
   and mastery values without duplication.
- The Sources & Licenses view works offline and displays credit, source and license links, snapshot
  date, and modification status.

Covers FR-019, FR-022, FR-023, SC-008, SC-009, and the dataset contract.

## Scenario 2: Card Types, CEFR, and Creation

1. Open the initialized collection.
2. Study one bundled word-explanation card and one phrase-correction card from different CEFR levels.
3. Verify the word card reveals a French explanation.
4. Verify the correction card reveals a corrected phrase followed by a French explanation of the
   error.
5. Confirm each bundled card displays its CEFR level and that level does not change queue behavior.
6. Open Quick Add and verify the fields are labeled Mot français and Explication en français.
7. Add `œuvre` / `résultat d'un travail ou d'une création`, then reload.

Expected outcomes:

- The learner-created card remains a word-explanation card with no invented CEFR level.
- Words and explanations retain `é`, `â`, `œ`, and apostrophes exactly.
- Supported formatting renders on study cards.
- Script, frame, link, image, and raw HTML input does not execute or load external content.

Covers FR-011 through FR-013, FR-020, FR-021, and the card metadata and formatting contracts.

## Scenario 3: Queue and Rating Invariants

Use a controlled three-card version 2 fixture to isolate queue behavior:

1. Start a session with the three cards.
2. Confirm the first side shows a French word, reveal its French explanation, then show the word again;
   confirm progress and counts do not change.
3. Rate the first card Hard; confirm it moves behind the other two and the queue still contains three
   unique cards.
4. Rate the next card Good; confirm it leaves the queue.
5. Rate the next card Easy; confirm it leaves the queue and mastery increases once.
6. Rate the repeated Hard card Good and inspect the summary.

Expected outcomes:

- The current card and at most two upcoming cards are visible during the session.
- Remaining count follows queue length; visual progress never exceeds 100%.
- Final totals are Hard 1, Good 2, Easy 1, mastered 1.
- No card is lost, duplicated in the queue, or counted twice for one transition.

Covers FR-001 through FR-008, FR-010, FR-017, and the Study Session invariants.

## Scenario 4: Undo Boundary

1. Start a new session and rate the first card Easy.
2. Undo within five seconds.
3. Confirm the card returns to the front with its previous mastery, queue, progress, and totals.
4. Rate it Good, wait at least five seconds, and attempt Undo.
5. Rate another card and then attempt to undo the earlier rating.

Expected outcomes:

- The first undo succeeds and only the replacement Good rating remains effective.
- Expired undo and undo of a non-latest rating have no effect.
- Reload during an open undo window preserves the committed rating and closes the transient window.

Covers FR-009 and the Undo Opportunity model.

## Scenario 5: Keyboard, Motion, and Viewport

1. Create a clean session and set the browser viewport to 320 pixels wide.
2. Enable reduced motion.
3. Complete the session using only Tab, Enter, Space, keys 1-3, and Ctrl+Z or Cmd+Z.
4. Repeat with very long text, an unbroken word, and a fenced code block.
5. Disable vibration permission or use a device without vibration.

Expected outcomes:

- Every action is reachable with visible focus and equivalent queue/summary results.
- State changes remain clear without large movement, sparkle, pulse, or haptics.
- Card content scrolls without horizontal page overflow or inaccessible primary controls.
- Status changes are announced to assistive technology.

Covers FR-014 through FR-016 and SC-005 through SC-007.

## Scenario 6: Migration and Retained-Data Recovery

Use test setup or browser developer tools to exercise the persistence contract without logging card
content:

1. Load a valid version 1 document containing learner cards and an active session.
2. Verify migration preserves all card/session values, sets schema version 2 and null seed version,
   and adds no bundled cards.
3. Load with no retained value and verify pristine dataset initialization.
4. Load invalid JSON.
5. Load a document with an unsupported schema version.
6. Load documents with duplicate card IDs, missing card references, and incorrect counters.
7. Simulate write failure while rating and while undoing.
8. Confirm fresh start only after explicit learner confirmation.

Expected outcomes:

- Each case produces the outcome specified by the persistence contract.
- Invalid and unsupported raw values are not replaced before confirmation.
- Confirmed fresh start restores exactly one pristine current dataset copy with empty history.
- Failed writes leave the previous committed state authoritative.
- Persistence unavailability permits disclosed in-memory use.
- Reload clears transient side, animation, transition-lock, and undo state only.

Covers FR-012, FR-018, FR-023, SC-009, and all persistence contract tests.

## Scenario 7: Responsiveness Evidence

Run at least 200 reveal/rating actions across the supported mobile and desktop device set and record the
time from input to visible feedback.

Expected outcomes:

- At least 95% show feedback within 500 ms.
- Gesture animations remain smooth under normal supported-device load.
- A 500-card collection initializes and permits study without validation or layout failure.

Covers SC-002 and the research operating envelope.

## Human Outcome Studies

The following specification criteria require representative learners and are release evidence rather
than automated merge gates:

- SC-001: At least 18 of 20 first-time learners complete the primary flow without assistance.
- SC-006: At least 17 of 20 learners describe the screen as focused and identify the current card,
  progress, and rating choices within five seconds.

Record participant count, device category, result, and observation date without collecting card
content or unnecessary personal data.
