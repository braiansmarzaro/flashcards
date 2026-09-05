# Phase 0 Research: Local Spaced Repetition

## 1. Scheduling Algorithm and Dependency

**Decision**: Use `ts-fsrs` 5.4.2, which implements FSRS 6 and supports Node.js 20+, behind the
existing `SpacedRepetitionAlgorithm` domain port. Pin the package version and identify the application
configuration as `fsrs-6-v1` independently of the package release number.

**Rationale**: Scheduling quality is core domain logic with a maintained, tested implementation
available. `ts-fsrs` has no runtime dependencies, exposes typed New/Learning/Review/Relearning state,
supports replay/rescheduling helpers, and matches the project's Node.js baseline. The application ID
allows deliberate scheduling migrations rather than silently changing retained behavior on package
upgrade.

**Alternatives considered**:

- Continue the custom adaptive SM-2 approximation: small, but educational behavior and edge cases
  would become application-owned without sufficient evidence.
- Implement FSRS locally: duplicates complex, evolving math and violates simplicity before abstraction.
- Add the native optimizer binding: unnecessary for v1 and introduces native/WASI operational cost;
  default FSRS parameters are sufficient until enough local review history exists to justify training.

## 2. Rating Mapping and Session Semantics

**Decision**: Preserve stored and displayed `hard`, `good`, and `easy`. Map application `hard` to FSRS
`Again`, `good` to `Good`, and `easy` to `Easy`; do not emit FSRS `Hard` in v1. Keep immediate in-session
Hard requeue as queue behavior separate from the calculated future due time.

**Rationale**: Existing Hard means failed recall and already repeats in the same session, which is
semantically FSRS Again. Mapping it to FSRS Hard would incorrectly treat a failed answer as recalled.
Preserving application values avoids rewriting history and existing controls.

**Alternatives considered**:

- Map Hard to FSRS Hard: label-aligned but behaviorally wrong for the established failed-recall action.
- Rename Hard to Again now: clearer terminology, but creates unrelated UI and baseline-contract churn.
- Add a fourth rating: expands interaction and accessibility scope without a user requirement.

## 3. FSRS Configuration and Determinism

**Decision**: Use request retention `0.90`, maximum interval `36,500` days, short-term scheduling with
one `10m` learning step and one `10m` relearning step, default FSRS weights, and fuzz disabled. Persist
the complete normalized configuration identity with the scheduler version, not per-card copies.

**Rationale**: A 90% target is the established general-purpose default. One short step supports
learning/relearning without turning this feature into a configurable scheduler. Disabling fuzz makes
idempotent replay, migration reconstruction, and boundary tests exact; the collection scale does not
yet require interval dispersion.

**Alternatives considered**:

- Enable fuzz: can distribute a large workload but complicates exact replay and offers little value at
  the current scale.
- Expose retention and learning steps: increases cognitive and validation burden before user demand.
- Disable short-term scheduling: loses explicit learning and relearning states required by the spec.

## 4. Persisted Schedule Projection

**Decision**: Continue using indexed `due_at`, `algorithm_id`, and validated JSON `algorithm_state` on
`card_progress`. Store the complete FSRS card projection in the JSON value and retain existing previous
schedule values on every rating event for exact undo. Components receive only learner-facing due and
next-review projections.

**Rationale**: The existing schema already supports an indexed eligibility query, version identity,
opaque algorithm evolution, and exact before-values. Zod validation at repository and HTTP boundaries
prevents malformed state from reaching scheduling behavior without adding many algorithm-specific SQL
columns.

**Alternatives considered**:

- Add a column for every FSRS value: queryable but tightly couples migrations to library state and
  duplicates a projection only consumed as a unit.
- Derive every schedule from history on every request: authoritative but fails the performance goal.
- Store schedule only in rating events: makes due selection require expensive replay.

## 5. Migration and Recovery

**Decision**: On first `fsrs-6-v1` startup, rebuild each card schedule by replaying its ordered,
effective rating events through the adapter. Map historical ratings with the v1 mapping, ignore reversed
events, validate every result, and update all projections in one migration/reconciliation transaction.
Unreviewed cards become New. Immutable rating history remains unchanged and is the recovery source.

**Rationale**: Existing provisional scheduler state does not have FSRS-compatible meaning. Replay uses
the durable facts deliberately retained by feature 003 and makes interrupted retries deterministic.

**Alternatives considered**:

- Translate adaptive ease/interval values: no reliable semantic conversion exists.
- Reset every card to New: discards personal progress and creates an avoidable workload spike.
- Trust unknown JSON: can produce invalid intervals or corrupt subsequent transitions.

## 6. Due and New-Card Selection

**Decision**: At session start, select all non-New schedules with `due_at <= serverNow`, ordered by
due time then stable card ID. Append New cards ordered by card creation time then ID, limited by the
remaining daily allowance. Persist the resulting session snapshot and never re-evaluate it in place.

**Rationale**: Reviews take priority, deterministic ordering makes retries and tests stable, and the
existing session snapshot protects active work from clock or setting changes.

**Alternatives considered**:

- Random shuffle: weakens reproducibility and can obscure overdue priority.
- Daily review cap: hides due work; learners can already leave and resume an active session.
- Re-evaluate during a session: can add/remove cards unexpectedly after clock or setting changes.

## 7. Local-Day Accounting and Preferences

**Decision**: Persist one IANA time-zone identifier and a daily new-card limit (default 10, range
0–100). Initialize the time zone from the browser's resolved zone, validate it server-side, and derive
`YYYY-MM-DD` with `Intl.DateTimeFormat`. Record each card's first introduction with local date,
timestamp, and session ID; a card can be introduced only once.

**Rationale**: An IANA zone handles daylight-saving boundaries across restart more reliably than a
fixed offset. Recording introduction at session creation prevents reload from granting another daily
allowance and avoids inferring introduction from a later rating.

**Alternatives considered**:

- Server process time zone: may differ from the learner when the local server is accessed remotely.
- Client-supplied date on each start: easy to falsify accidentally and unstable across devices/tabs.
- Rolling 24-hour window: conflicts with the daily mental model in the specification.

## 8. Transactions, Undo, and Idempotency

**Decision**: Extend the existing rating transaction to update the FSRS projection, event before-values,
queue, progress, and completion together. Daily introduction rows join the session-start transaction.
Settings updates use command IDs and the mutation ledger. Undo restores the exact stored prior schedule;
it does not reverse the algorithm mathematically.

**Rationale**: Existing transaction and command-ledger patterns already guarantee durable exactly-once
behavior. Restoring before-values is more reliable than asking a changing dependency to calculate an
inverse transition.

**Alternatives considered**:

- Recalculate undo from remaining history each time: valid but slower and sensitive to configuration
  version changes.
- Delay rating persistence through the undo window: risks losing valid work on process exit.

## 9. API and Presentation Boundary

**Decision**: Extend state responses with due review count, available new count, next review time, and
validated preferences. Add one idempotent settings endpoint. Keep session and rating endpoints stable;
their authoritative responses include updated projections used for next-review feedback.

**Rationale**: This is the smallest contract extension that supports pre-session workload, local
configuration, caught-up guidance, and post-rating feedback without exposing raw FSRS internals.

**Alternatives considered**:

- Separate scheduling API: adds an unnecessary service boundary around the same transaction owner.
- Compute counts in the browser: leaks scheduling policy and risks disagreement with server time.

## 10. Testing Strategy

**Decision**: Test the adapter with fixed clocks and canonical schedule fixtures; repository behavior
with temporary SQLite files, fixed IDs, injected failures, exact due boundaries, IANA zones, and
restart; API schemas and idempotency at the route boundary; components with mocked authoritative
responses; and critical journeys in Playwright. Every test starts with the repository-required
assertion guard.

**Rationale**: Layered deterministic tests isolate algorithm mapping while proving actual persistence,
transaction, browser, accessibility, and performance behavior.

**Alternatives considered**:

- Snapshot only `ts-fsrs` output: brittle across intentional dependency upgrades and insufficient for
  application policy.
- Browser tests only: too slow and imprecise for migration, time, and rollback matrices.

## Resolution Status

All Technical Context choices are resolved. No `NEEDS CLARIFICATION` items remain.
