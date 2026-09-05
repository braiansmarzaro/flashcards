# Feature Specification: Personal Study Insights

**Feature Branch**: `005-personal-study-insights`

**Created**: 2026-09-04

**Status**: Draft

**Input**: User description: "Create a new plan for personal insights: 7/30-day activity, retention trend, difficult cards, and review workload."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand Recent Study Activity (Priority: P1)

As a learner, I want to see my study activity over the last 7 and 30 local calendar days so that I can
understand how much practice I have actually completed without turning study into a streak contest.

**Why this priority**: Recent activity is the simplest trustworthy overview and establishes the shared
time-window behavior used by the other insights.

**Independent Test**: Seed effective ratings on controlled timestamps around local-day and 7/30-day
boundaries, open insights, and verify daily counts and period totals include exactly the expected work.

**Acceptance Scenarios**:

1. **Given** effective ratings within and outside the last 7 and 30 local calendar days, **When** the
   learner opens insights, **Then** the product shows daily review counts and totals for both periods.
2. **Given** a rating was undone, **When** activity is calculated, **Then** that reversed rating does not
   contribute to any daily count or period total.
3. **Given** there is no effective activity in a period, **When** insights opens, **Then** the period is
   shown as zero activity with an understandable empty state.

---

### User Story 2 - Interpret Retention and Difficult Cards (Priority: P2)

As a learner, I want to see how consistently I retain material and which cards require the most effort
so that I can focus future study without interpreting raw event history myself.

**Why this priority**: Retention and card difficulty turn activity history into actionable personal
feedback while remaining grounded in ratings the learner already made.

**Independent Test**: Seed controlled Hard, Good, Easy, and reversed ratings across both windows and
cards, then verify period retention values, daily trend points, qualification rules, and card ranking.

**Acceptance Scenarios**:

1. **Given** effective ratings in the selected period, **When** retention is shown, **Then** it equals the
   share of Good and Easy ratings among all Hard, Good, and Easy ratings and includes the attempt count.
2. **Given** effective ratings across multiple local days, **When** the trend is shown, **Then** each day
   with attempts shows its retention value and attempt count while days without attempts show no rate.
3. **Given** cards with at least three effective lifetime ratings, **When** difficult cards are shown,
   **Then** cards are ordered by highest Hard-rating share, then most recent Hard rating, then stable card
   identity, and each row shows attempts and Hard ratings.
4. **Given** cards with fewer than three effective lifetime ratings, **When** difficult cards are shown,
   **Then** they are omitted to avoid presenting sparse history as a reliable difficulty signal.

---

### User Story 3 - Anticipate Review Workload (Priority: P3)

As a learner, I want to see reviews due now and over the next 7 and 30 local calendar days so that I can
plan study time without changing the schedule or starting a session.

**Why this priority**: Workload forecasting is useful after historical insights are trustworthy and must
remain a read-only view of the existing schedule.

**Independent Test**: Seed unseen, overdue, due-now, and future schedules at controlled times around
local-day and daylight-saving boundaries, then verify overdue, today, 7-day, and 30-day workload counts.

**Acceptance Scenarios**:

1. **Given** overdue and future scheduled cards, **When** workload is shown, **Then** overdue cards are
   counted separately and future cards appear exactly once in the local day on which they become due.
2. **Given** cards due today and within the next 7 and 30 local calendar days, **When** workload is shown,
   **Then** the product shows today, next-7-day, and next-30-day totals plus daily counts.
3. **Given** unseen cards without a scheduled due time, **When** workload is shown, **Then** they are not
   counted as due review workload.
4. **Given** no review is scheduled, **When** workload is shown, **Then** an understandable empty state is
   displayed without implying that study history is missing.

### Edge Cases

- A rating exactly at the start of a local-day window is included; one instant before it is excluded.
- Daylight-saving changes produce one bucket per local calendar date rather than fixed 24-hour buckets.
- Future device-clock changes do not rewrite retained event times or produce negative workload buckets.
- Reversed ratings disappear from all historical calculations after undo and reappear only if a new
  effective rating is committed.
- A card with equal difficulty metrics uses deterministic tie-breaking so its position does not flicker.
- Retention with zero effective attempts is unavailable rather than displayed as 0%.
- Corrupt or unreadable retained history produces the existing recoverable data-error experience rather
  than silently showing partial insights.
- Insight calculations remain read-only and cannot alter study history, schedules, or active sessions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST provide one personal insights view reachable from the existing collection
  experience without requiring an account or network service.
- **FR-002**: The insights view MUST derive all values from the learner's retained local effective rating
  history and current card schedules and MUST NOT create a second source of study truth.
- **FR-003**: Historical calculations MUST exclude every rating that has been reversed by undo.
- **FR-004**: Activity MUST be grouped by local calendar date and MUST show daily counts and totals for
  the inclusive trailing 7-day and 30-day windows ending on the current local date.
- **FR-005**: Retention MUST be defined as `(Good + Easy) / (Hard + Good + Easy)` for effective ratings
  and MUST always be accompanied by its effective-attempt count.
- **FR-006**: The product MUST show retention summaries for the trailing 7-day and 30-day windows and a
  daily 30-day trend; a date with no attempts MUST have no retention rate rather than a zero rate.
- **FR-007**: Difficult cards MUST be calculated from effective lifetime ratings and MUST include only
  cards with at least three effective ratings.
- **FR-008**: Difficult cards MUST rank by descending Hard-rating share, descending most-recent Hard
  timestamp, and stable card identity, and MUST show at most ten cards.
- **FR-009**: Each difficult-card result MUST identify the card without exposing its answer by default
  and MUST show total effective attempts and Hard-rating count.
- **FR-010**: Review workload MUST count only cards with a current scheduled due time and MUST exclude
  unseen cards that have no due time.
- **FR-011**: Workload MUST show overdue, due-today, trailing next-7-local-day, and next-30-local-day
  totals, plus one count for each local date in the future 30-day horizon.
- **FR-012**: A scheduled card MUST contribute to exactly one workload category date; aggregate totals
  may include that date according to their documented horizon.
- **FR-013**: All date-window boundaries MUST be evaluated consistently from one authoritative current
  time and the learner's current local time-zone rules for each insight response.
- **FR-014**: Refreshing insights after a rating or undo MUST show the newly effective history and current
  schedule without requiring a product restart.
- **FR-015**: Insight retrieval MUST be read-only and MUST NOT change rating history, scheduling state,
  session queues, preferences, or active-session behavior.
- **FR-016**: The insights view MUST provide text equivalents for charted values, keyboard access,
  visible focus, narrow-screen readability, and reduced-motion behavior consistent with existing study.
- **FR-017**: The feature MUST remain entirely local and MUST NOT add accounts, cloud synchronization,
  telemetry, social comparison, streaks, goals, notifications, generated advice, or data export.
- **FR-018**: Empty and unavailable states MUST distinguish no activity, insufficient difficulty data,
  no scheduled workload, and recoverable retained-data errors.

### Key Entities

- **Insight Window**: A 7-day or 30-day range of local calendar dates anchored to one authoritative
  current instant and local time zone.
- **Daily Activity**: The count of effective ratings committed on one local calendar date.
- **Retention Measure**: Successful and total effective attempts for a period or date, with a rate only
  when at least one attempt exists.
- **Difficult Card Insight**: A qualified card's effective attempt count, Hard count and share, latest
  Hard time, and deterministic rank.
- **Review Workload**: Current scheduled-card counts separated into overdue and future local due-date
  buckets over a 30-day horizon.
- **Personal Insights Snapshot**: A read-only, internally consistent set of activity, retention,
  difficulty, and workload values calculated at one authoritative time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across 100 controlled histories spanning local-day, 7-day, 30-day, undo, and daylight-saving
  boundaries, activity and retention values match the expected effective ratings in every case.
- **SC-002**: Across 100 controlled schedule sets, every scheduled card appears in the correct workload
  date and no card is duplicated or omitted from the applicable aggregate totals.
- **SC-003**: Across 50 controlled card histories, difficult-card qualification and ordering are stable
  and correct for every tie and sparse-history case.
- **SC-004**: With 500 cards and 10,000 retained rating events, at least 95% of insight views display all
  values within 0.5 seconds on the supported local device set.
- **SC-005**: In first-use evaluation, at least 90% of representative learners can identify their recent
  activity, explain the displayed retention measure, find a difficult card, and identify upcoming review
  workload without assistance.
- **SC-006**: All insight information remains understandable and operable at 320 pixels wide, by keyboard,
  and with reduced motion enabled, with text access to every value conveyed visually.
- **SC-007**: Opening or refreshing insights changes zero retained ratings, schedules, session queue
  entries, preferences, or study summaries across 100 persistence checks.

## Assumptions

- One learner uses one local installation, and device-local calendar dates are meaningful for personal
  reflection even if the device time zone later changes.
- Good and Easy represent retained recall for this descriptive metric; Hard represents a miss. The metric
  does not claim to measure scientific long-term retention beyond the learner's recorded ratings.
- The 7-day window includes today and the preceding 6 local dates; the 30-day window includes today and
  the preceding 29 local dates.
- Future workload horizons include today plus the following 6 or 29 local dates; overdue is reported
  separately, while due-today contributes to both today's bucket and applicable horizon totals.
- Current schedules and effective rating events delivered by local spaced repetition are available before
  this feature is implemented.
- Card prompts may be shown in difficult-card results, but explanations remain concealed until the learner
  deliberately opens the card through an existing study-safe interaction.
