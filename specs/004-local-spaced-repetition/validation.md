# Validation: Local Spaced Repetition

**Validated**: 2026-09-04  
**Database**: `frontend/data/spaced-repetition-validation.sqlite`  
**Browser server**: port 3100; port 3000 was not used

## Automated Gates

| Gate | Outcome |
|---|---|
| `npm run lint` | PASS, 0 warnings |
| `npm run typecheck` | PASS |
| `npm run test:dataset` | PASS, 9 tests |
| `npm run test` | PASS, 29 files and 108 tests |
| `npm run test:e2e` | PASS, 27 desktop/mobile tests |
| `npm run build` | PASS |
| SQLite `integrity_check` | PASS, `ok` |
| SQLite `foreign_key_check` | PASS, no violations |

Every Vitest and touched Playwright test starts with an assertion guard. Browser-bundle boundary coverage rejects native SQLite imports, server modules, `ts-fsrs`, and raw scheduler state in client entries.

## Quickstart Scenarios

| Scenario | Automated outcome | Manual outcome |
|---|---|---|
| 1. Gradual First Study | PASS: daily introduction repository, API, component, and browser tests cover the default limit, restart, and retained schedules. | Not separately repeated; the full browser journey passed in Chromium desktop and mobile. |
| 2. Due Boundary and Priority | PASS: repository tests cover overdue, exact-due, future, due ordering, New ordering, allowance, and command replay. | Not separately repeated; fixed-clock integration evidence passed. |
| 3. Rating Progression | PASS: FSRS unit/repository and browser tests cover Hard/Again repetition, Good, Easy, and exact eligibility boundaries. | Not separately repeated; the mixed rating browser journey passed. |
| 4. Exact Undo and Failure Atomicity | PASS: exact schedule, queue, completion, deadline, API, restart, and injected rollback tests passed. | Not separately repeated; completion undo passed in desktop and mobile browsers. |
| 5. Migration and Reconstruction | PASS: checksum, 50 reopen cycles, deterministic effective-event replay, reversed-event exclusion, malformed state, unchanged history, and rollback tests passed. | Not separately repeated; corrupt-state recovery and fresh start passed in both browser projects. |
| 6. Local-Day Limits | PASS: IANA and both DST-direction tests plus restart, local-midnight, and daily-limit browser coverage passed. | Not separately repeated; browser local-day journey passed. |
| 7. Learner Experience and Accessibility | PASS: keyboard, reduced motion, 320-pixel layout, semantic focus, and unavailable vibration coverage passed. | Not separately repeated; desktop and mobile Playwright projects passed. |
| 8. Performance | PASS: 500 cards, 10,000 seeded events, 200 mixed operations, due/day index plans, and integrity assertions passed. | Not separately repeated; measurements were collected by the target-scale test. |

## Performance Evidence

Chromium desktop p95 for 50 operations of each kind:

- State load: 47.3 ms
- Idempotent session start: 3.3 ms
- Rating: 54.8 ms
- Undo: 88.8 ms

Mobile-project p95 values were 37.5 ms, 2.9 ms, 47.5 ms, and 83.5 ms respectively. All measured p95 values were below the 500 ms requirement. Due selection used `card_progress_due_at`; daily allowance used `daily_card_introductions_local_date`. Normal request measurements retained 10,050 immutable events after 50 rate/undo cycles without startup reconstruction.

## Unresolved Evidence

The production build succeeds but Turbopack warns that tracing the configurable SQLite path through `next.config.ts` may trace the whole project. This does not fail the build or affect runtime validation. Changing arbitrary `FLUXFLASH_DB_PATH` support solely to silence the warning was intentionally deferred.
