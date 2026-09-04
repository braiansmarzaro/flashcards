# Feature Specification: Local SQLite Study Persistence

**Feature Branch**: `003-local-sqlite-study`

**Created**: 2026-09-03

**Status**: Draft

**Input**: User description: "Change the words and phrases to be stored in a local SQLite database, plus use the SQLite database for storing progress and how long since last time something was marked, allowing for subsequent implementation of spaced repetition algorithms"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keep Cards and Progress Locally (Priority: P1)

As a learner, I want all bundled and personal words and phrases, together with their study progress, to
remain in a local database so that closing and reopening the product never resets my collection.

**Why this priority**: Durable cards and progress are the foundation for every repeated study journey.

**Independent Test**: Initialize the product, add a card, rate bundled and personal cards, restart the
product, and verify that card content and current progress are unchanged.

**Acceptance Scenarios**:

1. **Given** a new installation with no study database, **When** the learner opens the product, **Then**
   one pristine copy of every bundled word and phrase is available from the local database.
2. **Given** a learner-created card and committed ratings, **When** the product is closed and reopened,
   **Then** the card, latest rating, mastery, and review count are restored.
3. **Given** a rating is committed, **When** storage fails during that change, **Then** no partial rating,
   queue, or progress change is retained or presented as successful.

---

### User Story 2 - Retain Review Timing History (Priority: P2)

As a learner, I want the product to remember when each card was last marked and its prior rating events
so that future study scheduling can use real learning history.

**Why this priority**: Last-review timing and rating history are required inputs for a later
spaced-repetition feature, while also making current progress accurate after restarts.

**Independent Test**: Rate a controlled card multiple times at known times, reverse one eligible
rating, and verify the latest effective rating, elapsed time, and retained history after restart.

**Acceptance Scenarios**:

1. **Given** a card has never been rated, **When** its progress is loaded, **Then** it has no latest
   rating time and no elapsed-since-last-rating value.
2. **Given** a card was last effectively rated at a known time, **When** its progress is loaded later,
   **Then** the elapsed time is calculated from that retained rating time.
3. **Given** a rating is undone, **When** card progress is loaded, **Then** the reversed event remains in
   history but the prior effective rating, time, mastery, and review count are restored.
4. **Given** the product is restarted, **When** review history is loaded, **Then** original event order
   and timestamps remain unchanged.

---

### User Story 3 - Preserve Existing Browser Data (Priority: P3)

As an existing learner, I want my retained cards and study history moved into the new local database
without duplication or loss so that the storage upgrade does not erase prior work.

**Why this priority**: Migration protects existing learner trust and data while the new database
becomes the sole authority.

**Independent Test**: Start with a valid retained study document, perform the upgrade, and compare all
card identities, content, progress, active-session state, and completed history before and after.

**Acceptance Scenarios**:

1. **Given** valid existing retained data and an unused new database, **When** migration completes,
   **Then** all valid cards and study state are present exactly once in the database.
2. **Given** migration is interrupted, **When** the learner returns, **Then** the original retained data
   remains available and migration can be retried safely.
3. **Given** the database already contains learner activity, **When** legacy retained data is found,
   **Then** the product does not merge or overwrite data automatically and presents a recoverable
   conflict.
4. **Given** migration has been verified, **When** the product reloads again, **Then** migration is not
   repeated and the database remains the sole study-data authority.

### Edge Cases

- Two nearly simultaneous rating inputs for the same current card create at most one effective event.
- Replaying a previously completed save or migration operation does not duplicate cards or events.
- Device time changes do not alter previously retained rating timestamps or event order.
- A reversed latest event exposes the preceding effective rating time, or no rating time when none
  exists.
- An unreadable or incompatible database is not silently replaced with the bundled dataset.
- A full disk, locked database, interrupted write, or failed schema upgrade leaves the last committed
  state intact.
- Bundled content updates do not silently overwrite learner progress or reinsert removed content.
- A card containing French diacritics, long content, and supported formatting round-trips unchanged.
- Large retained rating histories do not change current session rating behavior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST store bundled and learner-created words and phrases in one local SQLite
  database that remains available after product restart.
- **FR-002**: On first use, the product MUST initialize the database with exactly one pristine copy of
  every current bundled card and MUST NOT duplicate that dataset on ordinary startup.
- **FR-003**: The database MUST preserve each card's stable identity, kind, origin, optional CEFR level,
  source references, front and back content, and content timestamps without lossy conversion.
- **FR-004**: The product MUST store current progress for every card, including mastery, latest
  effective rating, latest effective rating time, and effective review count.
- **FR-005**: Every committed Hard, Good, or Easy decision MUST create a retained rating event with its
  card, session, order, outcome, and commit time.
- **FR-006**: Rating, queue, card-progress, undo, and session-completion changes caused by one learner
  action MUST commit atomically or have no retained effect.
- **FR-007**: Repeated or overlapping delivery of one learner action MUST create at most one rating
  event and one progress change.
- **FR-008**: The product MUST calculate time since a card's latest effective rating from its retained
  absolute rating time and the current time; it MUST NOT treat a previously calculated duration as
  authoritative.
- **FR-009**: Reversing an eligible rating MUST retain the event as reversed and restore the preceding
  effective progress, including latest rating time and review count.
- **FR-010**: Product restart MUST preserve card content, progress, active-session state, rating-event
  order and timestamps, and completed-session history.
- **FR-011**: The product MUST validate untrusted migration input and database output before exposing it
  to study behavior.
- **FR-012**: A valid existing browser-retained study document MUST be importable exactly once into an
  unused database without changing card identities, content, effective progress, active queue, rating
  history, or completed summaries.
- **FR-013**: Existing browser-retained data MUST remain untouched until the imported database result
  has been verified; interrupted or failed imports MUST be safely retryable.
- **FR-014**: The product MUST refuse automatic legacy import into a database that already contains
  learner activity and MUST preserve both data sources for recovery.
- **FR-015**: Schema upgrades MUST be ordered, atomic, repeatable after failure, and recorded so an
  applied upgrade is not rerun.
- **FR-016**: If the database cannot be opened, read, upgraded, or written, the product MUST explain
  that durable study data is unavailable and MUST NOT present uncommitted changes as retained.
- **FR-017**: A confirmed fresh start MUST preserve a recoverable backup of existing database state
  before initializing exactly one pristine bundled dataset copy.
- **FR-018**: The retained progress and event history MUST be sufficient for a later feature to derive
  review intervals from rating outcomes and elapsed time without reconstructing missing events.
- **FR-019**: This feature MUST NOT filter cards by due date, choose a spaced-repetition algorithm,
  calculate future intervals, or change the existing Hard, Good, Easy, and undo semantics.
- **FR-020**: Database operations MUST remain local to the single-learner installation and MUST NOT
  introduce accounts, cloud synchronization, or runtime content fetching.

### Key Entities

- **Card**: A bundled or learner-created word or phrase with stable identity, educational content,
  type, origin, optional CEFR metadata, source references, and content timestamps.
- **Card Progress**: The current effective learning state for one card, including mastery, latest
  rating, latest rating time, and review count.
- **Rating Event**: One ordered, timestamped Hard, Good, or Easy decision associated with a card and
  study session, including whether it was later reversed.
- **Study Session**: A bounded review attempt with its starting card snapshot, current queue, lifecycle
  times, and rating events.
- **Migration Record**: Evidence that a database schema upgrade, dataset initialization, or legacy-data
  import completed, used to make repeated startup safe.
- **Recovery Backup**: A recoverable copy of database state created before a confirmed destructive
  fresh start.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across 50 close, reopen, and process-restart trials, 100% of card identities, content,
  current progress, rating timestamps, active-session state, and completed summaries remain unchanged.
- **SC-002**: In 100 automated repetitions of mixed ratings, overlapping inputs, retries, undo, and
  injected write failures, no action creates duplicate events or leaves partial queue/progress state.
- **SC-003**: For controlled review times, 100% of elapsed-since-last-rating results are within one
  second of the expected value and never become negative.
- **SC-004**: Migration fixtures preserve 100% of valid legacy card IDs, content, progress, event order,
  active queues, and completed summaries without duplication; every failed migration preserves the
  original source.
- **SC-005**: First use, 50 ordinary startups, and a confirmed fresh start each produce exactly one
  copy of every bundled card.
- **SC-006**: With 500 cards and 10,000 retained rating events, at least 95% of collection loads and
  rating actions provide visible success or failure feedback within 0.5 seconds on the supported local
  device set.
- **SC-007**: Every database-open, schema-upgrade, import, and write failure tested presents a clear
  recovery state and preserves the last committed data.
- **SC-008**: A future scheduling prototype can read ordered rating outcomes and exact elapsed times for
  every reviewed card without changing or backfilling this feature's retained history.

## Assumptions

- This remains a single-learner, local-only product with no authentication, sharing, or synchronization.
- The product runs in an environment that provides a persistent writable local filesystem for its
  SQLite database.
- The existing bundled French dataset remains the source for first-use initialization; this feature
  changes its retained authority, not its educational content or licensing rules.
- Existing valid browser-retained version-2 documents are the only legacy format imported by this
  feature; older formats must first follow the existing migration path.
- Absolute rating timestamps are retained in UTC and elapsed values are derived when requested.
- Rating history is retained unless the learner explicitly confirms a fresh start.
- Selecting and implementing a spaced-repetition algorithm is a separate feature.
