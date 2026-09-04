# Validation: FluxFlash Deep Focus Study

## Automated Gates

| Gate                 | Command                               | Result                                            |
| -------------------- | ------------------------------------- | ------------------------------------------------- |
| Lint                 | `npm run lint`                        | Passed with no warnings or errors                 |
| Strict type-check    | `npm run typecheck`                   | Passed                                            |
| Dataset contract     | `npm run test:dataset`                | 1 file, 8 tests passed                            |
| Unit and integration | `npm run test`                        | 12 files, 41 tests passed                         |
| Browser workflows    | `npm run test:e2e -- --reporter=line` | 13 tests passed                                   |
| Production build     | `npm run build`                       | Passed; `/`, `/sources`, and `/study` prerendered |

The browser matrix includes retained-card recovery, the Hard/Good/Easy session invariants, five-second
undo, keyboard-only reduced-motion use at 320 pixels, and a desktop benchmark that initializes 500 cards and requires at least 95% of 200 committed rating interactions to announce feedback within 500 ms.

The matrix also verifies French authoring labels, exact preservation of accented words and
explanations, French study-side semantics, and a single accessible reveal control for the active card.

## Quickstart Coverage

| Quickstart scenario                 | Evidence                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| 1. Dataset validation and first use | Dataset contract plus first-use, 50-reload, reset, and offline sources browser tests |
| 2. Card types, CEFR, and creation   | Domain, collection, renderer, source-page, study-flow, and persistence tests         |
| 3. Queue and rating invariants      | Reducer, integration, and mixed-card browser session tests                           |
| 4. Undo boundary                    | Unit, atomic persistence, keyboard shortcut, expiry, and reload browser tests        |
| 5. Keyboard, motion, and viewport   | Accessibility integration and 320-pixel reduced-motion browser tests                 |
| 6. Migration and recovery           | Schema, storage, corrupt/unsupported data, migration, and fresh-start tests          |
| 7. Responsiveness evidence          | 500-card initialization and 200-action browser benchmark                             |

SC-001 and SC-006 require representative first-time learners and are not claimed by automation. The
participant protocol, anonymous evidence fields, and acceptance thresholds are recorded in
[usability-evidence.md](usability-evidence.md) for release evidence collection.

The 60-card editorial ledger and its CEFR, provenance, quotation, adaptation, and review checks are
recorded in [dataset-review.md](dataset-review.md).
