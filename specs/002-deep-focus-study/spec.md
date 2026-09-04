# Feature Specification: FluxFlash Deep Focus Study

**Feature Branch**: `main` (no branch hook configured)

**Created**: 2026-09-02

**Status**: Draft

**Input**: User description: "Read the FluxFlash Deep Focus SRS to create the baseline specification"

## Clarifications

### Session 2026-09-03

- Q: How should French content be gathered from the internet? → A: Curated open-source dataset bundled at build time
- Q: How should potentially incorrect French phrases be used in study cards? → A: Incorrect phrase, correction, and explanation
- Q: How should CEFR levels affect study sessions? → A: Display level only; sessions mix all levels
- Q: What minimum content should the bundled dataset contain? → A: 60 cards, 10 per CEFR level
- Q: How should the bundled 60-card dataset enter the learner's collection? → A: Seed on first use and fresh start

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete a Focused Study Session (Priority: P1)

As a learner, I want to review a deck one card at a time and rate each answer so that I can
complete a focused study session without distracting navigation.

**Why this priority**: Reviewing and rating cards is the product's primary value. This journey alone
provides a usable study experience.

**Independent Test**: Start a session with cards, reveal and rate cards through every supported input
method, and verify that the session reaches a completion summary with correct results.

**Acceptance Scenarios**:

1. **Given** a deck with at least one card, **When** the learner starts studying, **Then** the current
   card is prominent, upcoming cards are visually secondary, and session progress is visible.
2. **Given** a question is visible, **When** the learner taps, clicks, or presses Space, **Then** the
   answer is revealed without changing session progress.
3. **Given** a revealed card, **When** the learner rates it Hard by gesture, button, or key 1, **Then**
   the card returns at the end of the current session queue.
4. **Given** a revealed card, **When** the learner rates it Good by gesture, button, or key 2, **Then**
   the card leaves the current session queue.
5. **Given** a revealed card, **When** the learner rates it Easy by gesture, button, or key 3, **Then**
   the card leaves the queue and is counted as mastered.
6. **Given** the final queued card is completed, **When** no cards remain, **Then** the learner sees a
   session summary with rating and mastery totals.

---

### User Story 2 - Create and Keep Study Cards (Priority: P2)

As a learner, I want to begin with curated French cards, quickly add my own cards, and find them after
returning so that I can build a reusable personal study collection.

**Why this priority**: Persistent card creation makes repeated study possible, but an existing sample
deck can support the first study journey independently.

**Independent Test**: Add a valid card, leave and reopen the experience, and verify that the card and
its latest study state remain available.

**Acceptance Scenarios**:

1. **Given** the learner opens Quick Add, **When** they enter non-empty front and back content and
   save, **Then** the new card becomes available for study.
2. **Given** either side is empty or whitespace-only, **When** the learner attempts to save, **Then**
   the card is not created and the missing content is identified.
3. **Given** cards or session history have changed, **When** the learner returns on the same device,
  **Then** the latest saved cards and history are restored.
4. **Given** card content uses supported text formatting, **When** it is viewed during study, **Then**
  its formatting is presented while active embedded content is ignored.
5. **Given** a correction card, **When** the learner reveals its answer, **Then** the product shows
  both the corrected French phrase and a French explanation of the error.
6. **Given** bundled cards from multiple CEFR levels, **When** the learner starts a session, **Then**
  cards from all available levels may appear together and each card displays its level without
  filtering or changing its rating behavior.
7. **Given** no retained study data or a confirmed fresh start, **When** the collection initializes,
  **Then** one pristine copy of the bundled dataset is available without duplicate seeding.

---

### User Story 3 - Recover from a Mistaken Rating (Priority: P3)

As a learner, I want to undo an accidental card rating so that one mistaken gesture does not corrupt
my session result.

**Why this priority**: Undo protects trust in fast gesture-based interaction after the core study flow
is established.

**Independent Test**: Rate one card, invoke undo within and after the allowed interval, and verify the
queue, progress, and mastery totals in each case.

**Acceptance Scenarios**:

1. **Given** a card was rated less than five seconds ago, **When** the learner selects Undo, **Then**
   that card returns as the current card and its prior queue, progress, and mastery changes are
   reversed.
2. **Given** five seconds have elapsed since the last rating, **When** the learner views the controls,
   **Then** that rating can no longer be undone.
3. **Given** the learner undoes a rating, **When** they rate the restored card again, **Then** only the
   replacement rating contributes to session results.

---

### User Story 4 - Study with Accessible Controls (Priority: P4)

As a learner who uses a keyboard or reduced-motion setting, I want every study action to remain clear
and operable so that the experience does not depend on gestures or animation.

**Why this priority**: Accessible alternatives are required for the complete experience and broaden
who can use it, while the core rating behavior remains independently deliverable.

**Independent Test**: Complete a session using only the keyboard with reduced motion enabled and
verify visible focus, understandable feedback, and equivalent outcomes.

**Acceptance Scenarios**:

1. **Given** the learner uses only a keyboard, **When** they navigate and activate study controls,
   **Then** every action is reachable, visibly focused, and produces the same result as a gesture.
2. **Given** reduced motion is preferred, **When** cards are dealt, flipped, rated, or completed,
   **Then** state changes remain understandable without large movement, sparkle, or pulsing effects.
3. **Given** vibration is unavailable or disabled, **When** an action occurs, **Then** the action still
   succeeds and receives visible feedback.

### Edge Cases

- Starting study with no cards presents an empty state with actions to add cards or leave study.
- Repeated Hard ratings keep the card in the session without losing or duplicating it.
- A rating gesture that does not cross the commitment threshold returns the card without rating it.
- Only the most recent completed rating is eligible for undo; starting another rating closes the
  previous undo opportunity.
- Closing or reloading during the undo interval restores the last committed state rather than a
  partially reversed state.
- Unavailable or unreadable retained data produces a recovery state and does not replace prior data
  until the learner confirms a fresh start with the bundled dataset.
- Very long text, long unbroken words, code blocks, and small screens remain readable without hiding
  rating controls.
- Simultaneous pointer and keyboard input produces at most one rating for the current card.
- A correction card never presents an unverified phrase as intentionally incorrect; every such phrase
  has a reviewed correction and explanation in the bundled dataset.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST let a learner start a study session containing every card in their
  personal collection at the moment the session starts.
- **FR-002**: The study view MUST show one current card, up to two secondary upcoming cards, and the
  learner's progress through the session.
- **FR-003**: The learner MUST be able to reveal and conceal the current card's answer without rating
  the card.
- **FR-004**: The learner MUST be able to rate the current card Hard, Good, or Easy using gestures,
  visible controls, and documented keyboard equivalents.
- **FR-005**: A Hard rating MUST move the card to the end of the active queue without increasing the
  number of cards in that queue.
- **FR-006**: A Good rating MUST remove the card from the active queue.
- **FR-007**: An Easy rating MUST remove the card from the active queue and record it as mastered for
  the session.
- **FR-008**: Progress and session totals MUST reflect committed ratings exactly once and MUST remain
  consistent after Hard repetitions and undo operations.
- **FR-009**: The learner MUST be able to reverse the most recent rating for five seconds after it is
  committed; the reversal MUST restore all state affected by that rating.
- **FR-010**: When the active queue becomes empty, the product MUST show a completion summary including
  total rating counts and mastered cards.
- **FR-011**: The learner MUST be able to create a card with non-empty front and back content. If
  either side is empty or whitespace-only, the product MUST reject the card and identify that side.
- **FR-012**: Cards and committed session history MUST remain available after the learner closes and
  reopens the product on the same device unless the learner removes the retained product data.
- **FR-013**: Card fronts and backs MUST display bold text, italic text, inline code, and fenced code
  blocks entered with common lightweight formatting syntax. Embedded scripts, frames, and automatic
  external content MUST be ignored.
- **FR-014**: With no available cards, the product MUST show an empty state that offers both card
  creation and departure from study.
- **FR-015**: Every study action MUST be operable by keyboard with a visible focus indicator and MUST
  not require pointer gestures, vibration, color, or motion to understand the result.
- **FR-016**: The experience MUST honor the learner's reduced-motion preference while preserving all
  state changes and feedback.
- **FR-017**: A single learner action MUST produce at most one rating, even when multiple input methods
  are received nearly simultaneously.
- **FR-018**: If retained data cannot be read, the product MUST keep card creation available, state
  that prior cards and history could not be restored, and offer a fresh start with a pristine copy of
  the bundled dataset.
- **FR-019**: The product MUST include a build-time curated French study dataset obtained only from
  sources whose open licenses permit redistribution, preserve required attribution, and require no
  runtime internet access.
- **FR-020**: The bundled dataset MUST support correction cards whose front is an intentionally
  incorrect French phrase and whose back contains both the corrected phrase and a French explanation
  of the error; correction cards MUST be distinguishable from French word explanation cards.
- **FR-021**: Every bundled card MUST have one displayed CEFR classification from A1, A2, B1, B2, C1,
  or C2. The classification MUST be informational only; study sessions MUST include all available
  levels together and MUST NOT filter, sequence, or schedule cards by level.
- **FR-022**: The bundled dataset MUST contain at least 60 cards, with at least 10 cards assigned to
  each CEFR level from A1 through C2, and MUST include both word-explanation and phrase-correction
  cards overall.
- **FR-023**: On first use and after an explicitly confirmed fresh start, the product MUST initialize
  the personal collection with exactly one pristine copy of every bundled card. Ordinary reloads MUST
  preserve retained card state and MUST NOT append or restore duplicate bundled cards.

### Key Entities *(include if feature involves data)*

- **Card**: A study item with a stable identity, card kind (`word-explanation` or `phrase-correction`),
  optional CEFR level for learner-created cards, front content, back content, creation time, and
  current mastery state. Every bundled card has a CEFR level; a phrase-correction card's back contains
  a corrected phrase and its French explanation.
- **Study Session**: One learner's bounded review attempt, including its starting cards, active queue,
  progress, start and completion times, and aggregate results.
- **Rating Event**: A committed Hard, Good, or Easy decision for one card in one session, including its
  order and whether it was reversed.
- **Undo Opportunity**: The latest reversible rating, its prior session state, and the time at which it
  expires.
- **Session Summary**: Completed-session totals for Hard, Good, Easy, and mastered outcomes.
- **Bundled Dataset**: The versioned, attributed set of curated French cards used to initialize a
  learner's personal collection on first use and after a confirmed fresh start.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: During a moderated first-use test with at least 20 representative learners, at least 90%
  can start a session, reveal an answer, rate three cards, and reach the summary without assistance.
- **SC-002**: Learners can reveal or rate a card and see unambiguous feedback within 0.5 seconds for at
  least 95% of 200 timed actions across the supported device set.
- **SC-003**: In 100 automated repetitions of mixed Hard, Good, Easy, and undo actions, no card is lost,
  duplicated, or counted more than once per committed rating.
- **SC-004**: 100% of valid cards and committed session records remain available after 50 close and
  reopen trials on the same device.
- **SC-005**: All primary study actions can be completed using only a keyboard and with reduced motion
  enabled, with no difference in resulting queue or summary data.
- **SC-006**: In a post-session survey of at least 20 representative learners, at least 85% describe
  the study screen as focused and identify the current card, progress, and three rating choices within
  five seconds.
- **SC-007**: Across the supported device set, including a 320-pixel-wide display, 100% of primary
  study controls remain visible and operable while long card content remains readable by scrolling.
- **SC-008**: In a dataset validation check, the bundled dataset contains at least 60 cards and at
  least 10 at each A1–C2 level; 100% have exactly one valid level; both card kinds are present; and a
  mixed-level session displays each current card's level without altering queue or rating outcomes.
- **SC-009**: Across 50 ordinary reloads after first-use initialization, the number and identities of
  bundled cards remain unchanged; a confirmed fresh start restores exactly one pristine copy of each
  bundled card.

## Assumptions

- The baseline is a single-learner proof of concept with no accounts, sharing, synchronization across
  devices, collaborative decks, or administrative roles.
- A study session uses all cards in the learner's personal collection when it starts; deck selection and spaced
  scheduling across dates are outside this baseline.
- Card editing, deletion, import, export, search, and organization into multiple decks are outside
  scope unless specified by a later feature.
- Internet sources are reviewed during dataset preparation; the product does not scrape websites or
  call dictionary services while a learner uses it.
- First-use seeding makes bundled cards part of the learner's retained personal collection; a
  confirmed fresh start discards prior cards, mastery, active-session state, and session history
  before restoring the pristine bundled dataset.
- Cards and session history remain only on the device where they were created. Removing the product's
  retained data removes those cards and history.
- Supported text formatting is limited to bold, italic, inline code, and fenced code blocks. Links,
  images, active content, and externally embedded content are outside scope.
- Haptic feedback is an enhancement on devices that permit it and is never required to complete an
  action.
- The supported device set covers current touch phones at widths of 320 pixels and above and desktop
  computers with keyboard and pointer input. Assistive technology evaluation is included in acceptance.
