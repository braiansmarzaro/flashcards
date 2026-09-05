# Feature Specification: Local Spaced Repetition

**Feature Branch**: `004-local-spaced-repetition`

**Created**: 2026-09-04

**Status**: Draft

**Input**: User description: "Plan the suggested next step: complete trustworthy local spaced repetition for personal study and growth"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Review the Right Cards Today (Priority: P1)

As a learner, I want each study session to contain cards that need review now so that my effort is
directed toward durable recall instead of repeatedly reviewing the whole collection.

**Why this priority**: Selecting due material and scheduling its next review is the core learning value
of spaced repetition.

**Independent Test**: Start with new, due, and future-due cards at a controlled time, complete the due
cards with each rating, restart the product at later controlled times, and verify that only the correct
cards become due and no schedule is lost.

**Acceptance Scenarios**:

1. **Given** cards with reviews due now and cards due later, **When** the learner starts a regular
   session, **Then** the session contains every currently due review and no future-due card.
2. **Given** a revealed due card, **When** the learner rates it Good or Easy, **Then** it leaves the
   session and receives a future review time appropriate to its retained learning history.
3. **Given** a revealed due card, **When** the learner rates it Hard, **Then** it returns later in the
   current session and remains due until it is subsequently completed.
4. **Given** no cards are due, **When** the learner opens study, **Then** the product shows that review
   is complete and identifies when the next review becomes available.
5. **Given** a rating has been committed, **When** the product is closed and reopened, **Then** the
   card's next review and scheduling state are unchanged.

---

### User Story 2 - Introduce New Material Gradually (Priority: P2)

As a learner, I want a manageable number of unseen cards introduced each day so that a large local
collection does not create an overwhelming first session or an unsustainable future workload.

**Why this priority**: Controlled introduction turns the bundled collection into a repeatable learning
practice without weakening the due-review foundation.

**Independent Test**: Begin with more unseen cards than the daily limit, start and finish sessions on
two local calendar days, and verify the introduction limit, due-review priority, and retained progress.

**Acceptance Scenarios**:

1. **Given** unseen cards exceed the daily new-card limit, **When** a regular session starts, **Then**
   no more than that day's remaining allowance is introduced.
2. **Given** both overdue reviews and unseen cards exist, **When** a session starts, **Then** all due
   reviews are included before the allowed new cards.
3. **Given** the learner changes the daily new-card limit, **When** the next session starts, **Then**
   the new local setting controls how many additional unseen cards may be introduced.
4. **Given** the product restarts during a day, **When** another session starts, **Then** cards already
   introduced that day still count toward that day's limit.

---

### User Story 3 - Trust and Understand the Schedule (Priority: P3)

As a learner, I want clear schedule feedback and safe correction of mistakes so that I can understand
my workload without losing control of my personal study history.

**Why this priority**: A hidden or irreversible scheduler weakens trust even when its intervals are
technically correct.

**Independent Test**: Rate and undo cards, inspect due and next-review information, change the device
clock, and upgrade a fixture from retained pre-scheduling history without losing effective progress.

**Acceptance Scenarios**:

1. **Given** a completed rating, **When** its result is shown, **Then** the learner can see the card's
   next review in understandable relative or calendar terms.
2. **Given** the latest rating remains undoable, **When** the learner undoes it, **Then** the prior
   schedule, progress, session queue, and summary are restored exactly.
3. **Given** retained rating history from before scheduling, **When** scheduling is initialized, **Then**
   the product derives a valid schedule without changing or duplicating the original history.
4. **Given** scheduling rules change in a later product version, **When** retained data is upgraded,
   **Then** the product records the active scheduling version and preserves recoverable prior data.

### Edge Cases

- A card rated Hard repeatedly remains unique in the active queue and cannot complete accidentally.
- A review exactly at its due instant is eligible; a review one instant earlier is not.
- Future device-clock changes do not rewrite retained event timestamps or produce negative elapsed time.
- An interrupted or failed rating leaves the prior queue, progress, and schedule fully intact.
- An undo after session completion reopens the session and restores the prior schedule atomically.
- A scheduling-state value that is unreadable or belongs to an unsupported version is rebuilt from
  effective retained history or produces a recoverable error; it is never silently trusted.
- A learner-created card is eligible for gradual introduction under the same rules as bundled cards.
- Changing the daily limit never removes cards already present in an active session.
- The local day boundary is handled consistently across restart and daylight-saving changes.
- A long absence makes overdue cards available without multiplying or duplicating them.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST maintain one current scheduling state for every card, including whether
  it is unseen, learning, reviewing, or relearning and when it is next eligible for review.
- **FR-002**: A regular study session MUST include every due learning, reviewing, and relearning card
  plus no more than the remaining daily allowance of unseen cards.
- **FR-003**: Regular sessions MUST exclude cards whose next review is in the future.
- **FR-004**: Due reviews MUST appear before newly introduced cards, while ordering within each group
  MUST be deterministic for the session once it starts.
- **FR-005**: A Hard rating MUST return the card later in the current session without duplicating it
  and MUST place the card in a learning or relearning state.
- **FR-006**: A Good or Easy rating MUST remove the card from the current queue and calculate a future
  review from the card's effective retained learning history.
- **FR-007**: Easy MUST schedule a later review than Good when both are applied to otherwise identical
  card history at the same time.
- **FR-008**: The learner MUST be able to configure a local daily new-card limit from 0 through 100;
  the default MUST be 10.
- **FR-009**: The product MUST retain how many unseen cards were introduced on each local calendar day
  so restart cannot reset the daily allowance.
- **FR-010**: The collection view MUST show the current due count before a session begins.
- **FR-011**: When no card is due, the product MUST show the earliest future review time or state that
  no review is scheduled when the collection has no scheduled cards.
- **FR-012**: After a rating, the product MUST present understandable next-review feedback without
  requiring the learner to inspect internal scheduling values.
- **FR-013**: Rating, scheduling, queue, progress, session-completion, and daily-introduction changes
  caused by one learner action MUST commit atomically or have no retained effect.
- **FR-014**: Undo MUST restore the exact preceding scheduling state together with all existing rating,
  progress, queue, and summary state.
- **FR-015**: Replayed or overlapping commands MUST create at most one schedule transition and one
  effective rating event.
- **FR-016**: The product MUST retain the scheduling rule version associated with each current schedule
  and MUST detect unsupported or unreadable scheduling state.
- **FR-017**: Existing effective rating history MUST remain unchanged when scheduling is first enabled
  or later upgraded.
- **FR-018**: Scheduling initialization and upgrades MUST be atomic, repeatable after failure, and
  recoverable from retained rating history.
- **FR-019**: Active sessions MUST remain stable across clock changes, setting changes, and restarts;
  eligibility is evaluated when a new session is created, not while one is in progress.
- **FR-020**: All scheduling, settings, review selection, and history processing MUST remain on the
  learner's local installation without accounts, cloud synchronization, or runtime content services.
- **FR-021**: Existing keyboard, touch, reduced-motion, narrow-screen, recovery, and five-second undo
  behavior MUST remain available for scheduled sessions.
- **FR-022**: This feature MUST NOT add social comparison, streak pressure, notifications, generated
  study content, collection editing, tagging, import/export, or general analytics.

### Key Entities

- **Card Schedule**: The current scheduling projection for one card, including learning state, next
  review time, scheduling-rule version, and the retained values needed for the next transition.
- **Schedule Transition**: The scheduling result of one effective rating, linked to its rating event
  and containing enough prior state for exact undo and recovery.
- **Daily Introduction**: The learner's local-calendar record of unseen cards first introduced that
  day, used to enforce the daily allowance across sessions and restarts.
- **Study Preference**: A local learner setting containing the daily new-card limit.
- **Scheduled Session**: The immutable start-time selection of due cards and allowed unseen cards,
  ordered with reviews before new material and then governed by existing queue semantics.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across 500 controlled rating sequences, 100% of cards become eligible at the expected
  review boundary for their rating and prior learning state.
- **SC-002**: Across 100 mixed due, future, and unseen collections, regular sessions contain 100% of
  due cards, 0 future-due cards, and no more than the configured unseen-card allowance.
- **SC-003**: Across 100 rating, retry, failure, restart, and undo sequences, no card is duplicated,
  omitted from effective history, or left with a partial scheduling transition.
- **SC-004**: Existing retained histories produce the same effective schedules across 50 repeated
  initialization or upgrade attempts, with no rating event changed or duplicated.
- **SC-005**: At 500 cards and 10,000 retained rating events, at least 95% of session starts and rating
  actions provide visible feedback within 0.5 seconds on the supported local device set.
- **SC-006**: In first-use evaluation, at least 90% of representative learners can identify how many
  cards are due, complete a scheduled review, and identify when the next review occurs without help.
- **SC-007**: All scheduled-study actions remain operable by keyboard at 320 pixels wide and with
  reduced motion enabled, with identical retained outcomes to pointer use.

## Assumptions

- The product remains for one learner on one local installation with one active session at a time.
- Existing Hard, Good, Easy, five-second undo, and session-summary meanings remain user-visible.
- Hard represents an unsuccessful recall that must be seen again in the current session; Good and Easy
  complete the current-session appearance and differ in future interval length.
- A local calendar day, rather than a rolling 24-hour window, controls the new-card allowance.
- Due reviews are never hidden by a daily review limit in this feature; the learner may leave and resume
  an active session without losing it.
- The current retained rating events and absolute timestamps are the authoritative history used to
  initialize or recover scheduling state.
- Manual study-ahead mode is deferred; regular study is strictly due-based.
- Broader card management, backup/restore UI, and personal insight dashboards are separate later features.
