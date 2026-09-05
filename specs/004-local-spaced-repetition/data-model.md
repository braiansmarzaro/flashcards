# Data Model: Local Spaced Repetition

## Modeling Rules

- Rating events and server-assigned UTC timestamps remain immutable learning history.
- Current scheduling data is a validated projection that can be rebuilt from effective history.
- Eligibility uses server time; daily introduction uses the learner's validated IANA time zone.
- Session membership is fixed when a session starts.
- Rating, scheduling, queue, progress, undo, and completion changes remain atomic.

## Card Schedule

One current scheduling projection per card, stored with Card Progress.

| Field | Type | Rules |
| --- | --- | --- |
| `cardId` | UUID string | Primary and foreign key to Card |
| `state` | `new`, `learning`, `review`, or `relearning` | Validated scheduler state |
| `dueAt` | UTC timestamp | Indexed; eligible when non-New and `dueAt <= serverNow` |
| `lastReviewAt` | UTC timestamp or null | Null only before the first effective rating |
| `stability` | finite non-negative number | Scheduler-owned memory strength |
| `difficulty` | finite bounded number | Scheduler-owned recall difficulty |
| `elapsedDays` | non-negative integer | Scheduler-owned elapsed review days |
| `scheduledDays` | non-negative integer | Scheduler-owned interval projection |
| `repetitions` | non-negative integer | Effective scheduler transitions |
| `lapses` | non-negative integer | Effective failed-recall transitions |
| `schedulerId` | `fsrs-6-v1` | Application configuration/version identity |

The projection is serialized in the existing `algorithm_state` field while `due_at` remains a separate
indexed column. Repository mapping validates every field before scheduling. Raw scheduler state is not
part of the browser presentation contract.

### State Transitions

```text
new --Good/Easy--> learning/review
new --Hard(Again)--> learning
learning --Good/Easy--> learning/review
learning --Hard(Again)--> learning
review --Good/Easy--> review
review --Hard(Again)--> relearning
relearning --Good/Easy--> relearning/review
relearning --Hard(Again)--> relearning
```

The external scheduler determines the exact resulting state and due time. Application `hard` maps to
the scheduler's failed-recall transition and also returns the card to the current session queue.

## Schedule Transition

One transition is associated one-to-one with an effective Rating Event.

| Field | Type | Rules |
| --- | --- | --- |
| `ratingEventId` | UUID string | Existing event identity |
| `rating` | `hard`, `good`, or `easy` | Retained application rating |
| `committedAt` | UTC timestamp | Server-assigned transition time |
| `previousDueAt` | UTC timestamp | Exact pre-transition due time |
| `previousSchedulerId` | scheduler ID | Exact pre-transition version |
| `previousSchedulerState` | validated state | Exact pre-transition projection |
| `reversedAt` | UTC timestamp or null | Reversed events do not affect rebuilt state |

Existing rating-event before-value columns retain this data. Undo restores the previous values directly
in the same transaction that reverses progress and queue changes.

## Study Preference

One singleton local preference record.

| Field | Type | Rules |
| --- | --- | --- |
| `id` | integer | Always `1` |
| `dailyNewCardLimit` | integer | Inclusive range 0–100; default 10 |
| `timeZone` | IANA zone string | Must be accepted by the runtime time-zone database |
| `updatedAt` | UTC timestamp | Server-assigned on committed change |

The browser proposes its resolved IANA zone during initialization. The server validates and persists
it; later session starts use the retained value rather than a client-supplied date.

## Daily Introduction

Records the first session in which an unseen card entered study.

| Field | Type | Rules |
| --- | --- | --- |
| `cardId` | UUID string | Primary key; a card is introduced at most once |
| `localDate` | `YYYY-MM-DD` | Derived from `introducedAt` in the retained time zone |
| `introducedAt` | UTC timestamp | Server-assigned session-start time |
| `sessionId` | UUID string | Foreign key to the introducing session |

An index on `localDate` supports remaining-allowance calculation. Creating a session, its snapshot and
queue, and all new Daily Introduction rows is one transaction. Undo does not make a card unseen again.

## Scheduled Session

The existing Study Session, Session Cards, and Session Queue entities remain authoritative.

At creation:

1. Select all non-New cards due at or before server time, ordered by `dueAt`, then card ID.
2. Calculate `remaining = max(0, dailyNewCardLimit - introductionsForLocalDate)`.
3. Select up to `remaining` New cards ordered by card creation time, then card ID.
4. Append New cards after due reviews and persist one immutable snapshot and active queue.

Clock, preference, and due-state changes after creation do not alter the active session.

## Study State Projection

The collection response adds learner-facing scheduling summary fields:

| Field | Type | Rules |
| --- | --- | --- |
| `dueReviewCount` | non-negative integer | Due non-New cards |
| `availableNewCount` | non-negative integer | New cards allowed today, bounded by unseen count |
| `sessionCardCount` | non-negative integer | Sum available to a newly started regular session |
| `nextReviewAt` | UTC timestamp or null | Earliest future non-New due time |
| `preferences` | Study Preference | Current validated local settings |

The existing `dueCardCount` is replaced by `sessionCardCount` at the API boundary to remove ambiguity.
An active session remains resumable even when the newly calculated count is zero.

## SQLite Changes

Migration `004-local-spaced-repetition.sql`:

- Creates `study_preferences` with singleton, range, time-zone, and timestamp constraints.
- Creates `daily_card_introductions` with one row per card and indexes local date and session ID.
- Retains `card_progress(due_at, algorithm_id, algorithm_state)` and its due index.
- Retains rating-event previous schedule fields for exact undo.
- Records the immutable migration checksum through the existing migration ledger.

The migration initializes preferences, then application reconciliation replaces provisional scheduler
projections with `fsrs-6-v1` projections in one transaction. Effective events are replayed in
`committedAt`, session sequence order; reversed events are skipped. Unreviewed cards become New.

## Validation and Recovery

- Persisted scheduler JSON is unknown until strict validation succeeds.
- Non-finite numbers, invalid dates/states, mismatched scheduler IDs, and impossible counters fail.
- Unsupported state triggers transactional history reconstruction before study is exposed.
- If reconstruction fails, the database remains unchanged and the existing recovery surface is shown.
- Replaying migration or reconciliation yields the same schedule and no duplicate introductions.
- Fresh start resets schedules, preferences, and introductions only after the existing verified backup.
