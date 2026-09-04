# Contract: Local SQLite Persistence

## Boundary

Server-only persistence modules are the only code permitted to open the SQLite file or issue SQL.
Route Handlers call an application service, which calls a typed repository. Browser modules access
retained data only through the study API. Domain modules import neither HTTP nor database code.

## Database Lifecycle

### Open

1. Resolve `FLUXFLASH_DB_PATH`; otherwise use the documented ignored local default.
2. Create only a missing parent directory; never replace an existing database silently.
3. Open one process-local `better-sqlite3` connection from a server-only singleton.
4. Enable foreign keys, set a bounded busy timeout, and use WAL only with SQLite 3.51.3 or a documented
   patched backport containing the WAL-reset fix.
5. Run pending migrations and initialization before serving study requests.

The database and WAL companion files reside on one writable local filesystem, not a network share.
Tests inject a unique temporary path and close connections during teardown.

### Migrate

Each numbered migration executes in a transaction and records version, checksum, and applied time only
after all statements succeed. Applied checksums are verified at startup. Failure leaves the previous
schema authoritative and returns unavailable; startup never drops data or skips a version.

### Initialize

After migrations, an empty card table is seeded in one transaction with every bundled card, one
pristine progress row per card, source references, and dataset-version metadata. Ordinary startup does
not merge bundled cards. Confirmed fresh start uses the same initializer only after a successful backup.

## Repository Contract

The repository exposes typed operations for state load, card creation, session start/load, rating,
undo, history summaries, legacy import, and confirmed fresh start. It maps database rows to validated
domain values and uses prepared statements for all external values.

Reads derive `elapsedSinceLastRatingMs` from an injected/server clock and `last_rated_at`. Collection
and session reads omit full event history unless explicitly requested.

## Transaction Contracts

### Create Card

Insert Card, pristine Card Progress, and mutation-command record in one transaction. Exact command
replay returns the original card; a changed payload with the same ID conflicts.

### Start Session

Reject start when a session is already active. Insert session, immutable session-card snapshot, queue,
and command record in one transaction. Return only committed state.

### Rate Card

1. Check command ID and return the prior result for an exact replay.
2. Verify session is active and requested card is the queue head.
3. Assign server commit time and insert the event with progress and queue before-values.
4. Rotate/remove queue head, update Card Progress, and complete the session when required.
5. Record command result, commit, and return authoritative state and undo deadline.

Unique command and session-sequence constraints prevent duplicates. Stale or conflicting commands
roll back without retained effect.

### Undo

Verify the event is latest, effective, and within the server deadline. Mark it reversed, restore prior
progress, restore the card as queue head, reopen a just-completed session if needed, record the command,
and commit. Expired, repeated, or non-latest undo changes no rows.

## Legacy Import

1. Browser reads and validates the baseline version-2 key without changing it.
2. Server reports eligibility only when no import marker exists and the database is pristine/unrated.
3. Browser posts the document with a stable command ID.
4. One transaction replaces pristine state and records import completion.
5. Response returns card IDs and event/session counts.
6. Browser removes its key only after those values match the validated source.

Exact replay returns original success. Different or late imports conflict. Invalid input and transaction
failure leave both database and browser source unchanged.

## Recovery

A database open, migration, integrity, or write failure is surfaced as unavailable and never triggers
automatic seeding. A confirmed fresh start must copy the database plus required WAL state to a
recoverable backup before creating a pristine database. Backup failure cancels fresh start.

## Security and Privacy

- Card text is bound as statement data and never interpolated into SQL.
- Validation errors expose paths and safe categories, not content, SQL, paths, or stack traces.
- Card content and imported documents are not logged in production.
- Native database modules cannot be imported by browser code.
- The same-origin API is a single-learner local boundary, not a remotely exposed multi-user service.

## Contract Tests

- Empty startup and fresh start seed exactly once across 50 process restarts.
- Migrations are ordered, transactional, checksum-verified, and idempotent.
- Foreign-key and check constraints reject orphaned and invalid rows.
- Duplicate rating delivery creates one event and one progress update.
- Injected failures after every mutation step roll back the complete operation.
- Server timestamps produce stable last-rated values and increasing elapsed projections.
- Import preserves IDs/history, is idempotent, and leaves browser data until verification.
- Recovery never silently replaces a damaged database and requires a successful backup.
- Temporary-file tests pass `PRAGMA integrity_check` and `PRAGMA foreign_key_check`.
