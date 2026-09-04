# Phase 0 Research: Local SQLite Study Persistence

## 1. SQLite Runtime and Driver

**Decision**: Open one server-local SQLite file through `better-sqlite3` in server-only Next.js
modules. Use same-origin App Router Route Handlers with the Node runtime. Resolve the file from
`FLUXFLASH_DB_PATH`, with an ignored writable local-development default.

**Rationale**: The repository already has a Next.js runtime, so Route Handlers provide the required
local database boundary without a second service. The driver supports current Node releases, prepared
statements, and explicit transactions while staying out of browser bundles.

**Alternatives considered**:

- SQLite WebAssembly with OPFS: adds workers, browser/VFS compatibility, and cross-origin isolation.
- Separate root backend: adds process and deployment coordination without a separate service need.
- Continue with browser storage: does not satisfy the mandated SQLite format.

## 2. Connection and Durability Settings

**Decision**: Use one process-local connection, enable `foreign_keys`, use WAL journaling only with a
SQLite release containing the WAL-reset fix, set a bounded busy timeout, and retain default automatic
checkpointing. Keep the database on a writable local filesystem, never a network share.

**Rationale**: Foreign keys are disabled by default per connection. WAL fits short local read/write
transactions, but versions before SQLite 3.51.3 contain a rare multi-connection WAL-reset corruption
bug. One connection and a fixed driver version minimize concurrency risk.

**Alternatives considered**:

- Rollback journal: safe fallback if the bundled SQLite version lacks the WAL fix, but permits less
  read/write concurrency.
- Multiple independently opened connections: unnecessary for one learner and complicates lifecycle.

## 3. Schema and Migration Ownership

**Decision**: Use ordered SQL migration files executed transactionally and recorded with version,
checksum, and applied time. Use direct prepared SQL behind one typed repository rather than an ORM.

**Rationale**: The schema is small and relational. Explicit SQL makes constraints, indexes, migration
order, and rollback behavior reviewable while the repository prevents SQL from spreading into routes.

**Alternatives considered**:

- ORM migration framework: adds generated artifacts and lifecycle complexity without simplifying the
  current queries.
- Startup `CREATE TABLE IF NOT EXISTS` only: cannot safely evolve or audit schema changes.

## 4. Atomic Rating and Undo

**Decision**: Submit each mutation with a client-generated command ID. A rating transaction verifies
session and queue head, inserts one event, changes the queue and card progress, and completes the
session when needed. Undo marks the latest eligible event reversed and restores before-values in one
transaction. Unique command IDs make exact retries idempotent.

**Rationale**: Client locks improve interaction but cannot prevent retries or multiple tabs. Database
constraints and transactions enforce exactly-once durable behavior and prevent partial progress.

**Alternatives considered**:

- Whole-document replacement: rewrites unrelated data and gives the relational database no integrity
  ownership.
- Delayed five-second save: can lose a valid rating if the process exits during the undo window.
- Delete undone events: discards learning history needed by later scheduling analysis.

## 5. Review Time and Scheduling Readiness

**Decision**: Store server-assigned absolute UTC `committed_at` and optional `reversed_at` on every
rating event. Keep a `card_progress` projection with latest effective rating/time, mastery, and review
count. Derive elapsed time as `max(0, now - last_rated_at)` when requested. Do not add due dates,
intervals, ease factors, stability, difficulty, or algorithm versions.

**Rationale**: A persisted elapsed duration becomes stale immediately. Absolute timestamps and ordered
outcomes preserve the inputs future algorithms need without prematurely choosing SM-2, FSRS, or
another model.

**Alternatives considered**:

- Store elapsed seconds: requires continual updates or returns stale values.
- Store only latest progress: loses the event history needed to evaluate or migrate schedulers.
- Add generic scheduling columns: their meaning depends on the algorithm selected later.

## 6. Legacy Browser Import

**Decision**: Import only a completely validated baseline version-2 document and only while the new
database is a pristine, unrated seed. Copy all state in one transaction, record a stable import command
and completion marker, verify returned IDs/counts, then remove the browser key.

**Rationale**: Copy-then-verify prevents interruption from destroying the only prior copy. Empty-only
import avoids inventing a merge policy and preserves both sources when learner activity already exists.

**Alternatives considered**:

- Delete before import: creates a data-loss window.
- Merge into an active database: card and session conflicts have no unambiguous automatic resolution.
- Permanent dual writes: creates competing authorities and doubles failure modes.

## 7. HTTP and Client Boundaries

**Decision**: Browser code uses a typed asynchronous fetch client. Route Handlers validate with Zod,
delegate to an application service, and map typed outcomes to HTTP. The service owns orchestration and
server time; only the repository imports the driver. Mutation responses return authoritative state.

**Rationale**: This preserves inward dependency direction, keeps native code server-only, and lets the
client reconcile optimistic feedback after conflict or failure.

**Alternatives considered**:

- SQL in Route Handlers: duplicates transactions, mapping, and error policy.
- Native driver imports from shared persistence modules: risks inclusion in client bundles.

## 8. Testing and Recovery

**Decision**: Repository tests use a unique temporary database and injected clock, assert integrity and
foreign-key checks, and inject failures between mutation statements. API tests cover validation,
status mapping, idempotency, and safe errors. Playwright covers migration, restart, visible recovery,
and unchanged keyboard study behavior. Every `it()`/`test()` starts with an assertion guard.

**Rationale**: Pure tests cannot prove native database behavior, while browser tests alone cannot
exhaustively inject transaction failures. Layered deterministic coverage matches the constitution.

**Alternatives considered**:

- In-memory database only: misses file restart, permissions, WAL, backup, and migration behavior.
- Browser tests only: too slow and imprecise for constraint and rollback matrices.

## Resolution Status

All Technical Context choices are resolved. No `NEEDS CLARIFICATION` items remain.
