# Data Model: Local SQLite Study Persistence

## Modeling Rules

- Existing card kinds, rating meanings, queue transitions, and five-second undo remain unchanged.
- HTTP and legacy-import values are `unknown` until validated at their trust boundaries.
- Identifiers are non-empty UUID strings; timestamps are canonical ISO 8601 UTC strings.
- Rating transactions change event, queue, progress, and completion state atomically.
- SQL migrations are ordered integers with immutable checksums.
- Elapsed time is derived from an absolute timestamp and is not stored as an aging duration.

## Card

Durable educational content for one bundled or learner-created word or phrase.

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID string | Primary key; stable through migration |
| `kind` | `word-explanation` or `phrase-correction` | Determines valid content fields |
| `origin` | `bundled` or `learner` | Learner cards remain word explanations |
| `cefrLevel` | A1-C2 or null | Required for bundled cards; informational only |
| `term` | string or null | Non-empty only for word explanations |
| `incorrectPhrase` | string or null | Non-empty only for phrase corrections |
| `correctedPhrase` | string or null | Required and distinct for phrase corrections |
| `explanation` | string | Trimmed length 1-20,000 |
| `reviewed` | boolean or null | True for bundled phrase corrections |
| `createdAt` | UTC timestamp | Set once |
| `updatedAt` | UTC timestamp | Advances only for content changes |

Database checks enforce the discriminated content shape. Unicode and Markdown source round-trip
unchanged. `card_sources(card_id, source_id)` retains bundled provenance references.

## Card Progress

One current-state projection per card.

| Field | Type | Rules |
| --- | --- | --- |
| `cardId` | UUID string | Primary and foreign key to Card |
| `mastery` | `learning` or `mastered` | Easy may master; undo restores prior value |
| `lastRating` | rating or null | Latest non-reversed rating |
| `lastRatedAt` | UTC timestamp or null | Commit time of `lastRating`; both are null together |
| `reviewCount` | non-negative integer | Number of non-reversed events for the card |
| `updatedAt` | UTC timestamp | Time of latest progress mutation |

`elapsedSinceLastRatingMs = max(0, serverNow - lastRatedAt)` is a response projection and is null for a
never-rated card. Due date, interval, ease, stability, difficulty, and algorithm version are outside
this feature.

## Study Session

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID string | Primary key |
| `status` | `active` or `completed` | Completed is terminal except eligible undo reopens it |
| `startedAt` | UTC timestamp | Server-retained session start |
| `completedAt` | UTC timestamp or null | Non-null exactly when completed |
| `currentSide` | `front` or `back` | Reload normalizes to front |

A unique partial index permits at most one active session.

### Session Cards and Queue

- `session_cards(session_id, card_id, starting_position)` is the immutable session-start snapshot.
- `session_queue(session_id, card_id, position)` is the current ordered queue.
- Composite primary keys prevent duplicate cards within either set.
- Unique `(session_id, position)` ensures deterministic ordering.
- Hard moves the head after the current maximum position; Good and Easy remove it.

## Rating Event

Immutable evidence of one rating attempt. Undo marks an event reversed rather than deleting it.

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID string | Primary key |
| `commandId` | UUID string | Globally unique idempotency key |
| `sessionId` | UUID string | Foreign key to Study Session |
| `cardId` | UUID string | Foreign key to Card; queue head at commit |
| `rating` | `hard`, `good`, or `easy` | Closed set |
| `sequence` | positive integer | Unique and increasing per session |
| `committedAt` | UTC timestamp | Assigned by server in rating transaction |
| `reversedAt` | UTC timestamp or null | Set only by successful undo |
| `previousMastery` | mastery value | Restored by undo |
| `previousLastRating` | rating or null | Restored by undo |
| `previousLastRatedAt` | UTC timestamp or null | Restored by undo |
| `previousReviewCount` | non-negative integer | Restored by undo |
| `previousQueuePosition` | integer | Used to restore card as queue head |

An event is undoable only when it is the session's latest non-reversed event and server time is before
`committedAt + 5 seconds`. Counts and summaries are projections of non-reversed events.

## Migration Record

| Field | Type | Rules |
| --- | --- | --- |
| `version` | positive integer | Primary key; ordered |
| `checksum` | non-empty string | Must match the applied migration file |
| `appliedAt` | UTC timestamp | Recorded in the migration transaction |

`app_metadata` stores current dataset version and legacy-import status/command. Metadata insertion is
part of the same transaction as the operation it marks complete.

## SQLite Schema

| Table | Primary key | Responsibility |
| --- | --- | --- |
| `schema_migrations` | `version` | Applied schema evolution |
| `app_metadata` | `key` | Dataset and import state |
| `cards` | `id` | Educational content and metadata |
| `card_progress` | `card_id` | Current effective learning state |
| `card_sources` | `(card_id, source_id)` | Provenance references |
| `study_sessions` | `id` | Session lifecycle |
| `session_cards` | `(session_id, card_id)` | Starting snapshot |
| `session_queue` | `(session_id, card_id)` | Current queue |
| `rating_events` | `id` | Ordered timestamped history and undo before-values |
| `mutation_commands` | `command_id` | Idempotent operation fingerprint/result reference |

Finite values use `TEXT NOT NULL CHECK (...)`; booleans use integer checks; counts and positions are
non-negative integers. Foreign keys are enabled for every connection. Child keys are indexed, plus:

- `study_sessions(status)` with a unique partial active-session index.
- Unique `session_queue(session_id, position)`.
- Unique `rating_events(session_id, sequence)`.
- `rating_events(card_id, committed_at)` for history and later scheduling analysis.
- Unique `mutation_commands(command_id)` with operation and payload fingerprint.

## State Transitions

```text
no database --migrate/seed--> ready pristine database
pristine database + valid legacy document --verified import--> imported database
ready --start--> active session with snapshot and queue
active --Hard--> event + rotated queue + progress
active --Good--> event + removed queue head + progress
active --Easy--> event + removed queue head + mastered progress
active/completed --eligible undo--> reversed event + restored queue/progress
active --last removal--> completed session
recovery + confirmed fresh start --backup/seed--> ready pristine database
```

Each arrow that mutates retained state is one transaction.

## Initialization and Import

After migrations, an empty card table is seeded once with bundled Cards, pristine Card Progress rows,
and source references. Ordinary startup never merges missing bundled IDs.

Legacy import accepts only a validated baseline version-2 document while the database remains a
pristine, unrated seed. One transaction replaces seed state with imported cards, progress, session,
queue, events, summaries, and completion metadata. Existing timestamps remain unchanged. The browser
removes its source only after returned IDs and counts match.

## Recovery Outcomes

- `ready`: migrations and initialization succeeded.
- `conflict`: a valid command is stale, differs from an existing command ID, or cannot merge safely.
- `invalid`: request, imported document, or mapped database state failed validation; no mutation.
- `unavailable`: open, migration, integrity, read, or write failed; no uncommitted state is durable.

Corruption or migration failure never triggers automatic reseeding. Confirmed fresh start first creates
a recoverable backup of the database and any WAL state.
