# Research: Personal Study Insights

## Decision 1: Project insights from existing retained facts

**Decision**: Calculate every snapshot from effective rows in `rating_events`, current `card_progress`
schedules, and existing card prompts. Do not add an insight table, cached aggregate, telemetry stream, or
migration.

**Rationale**: Rating events already retain immutable UTC commit times and reversal state; schedules
already retain current `due_at`. At the target of 10,000 events and 500 cards, one bounded read and
in-memory projection is simpler, immediately reflects undo/schedule changes, and avoids cache
invalidation becoming a second source of truth.

**Alternatives considered**: Daily aggregate tables were rejected because every rating and undo would
need transactional aggregate maintenance. Client-side aggregation was rejected because it would expose
raw history, duplicate domain rules, and move authoritative calculation into presentation. A dedicated
analytics service was rejected because the product is one local installation.

## Decision 2: Use one server instant and a validated browser time zone

**Decision**: `GET /api/study/insights` accepts the browser's IANA time-zone identifier. The server
validates it with `Intl.DateTimeFormat`, captures `generatedAt` once from `StudyRuntime`, and passes both
into pure projection code. Projection formats each retained UTC instant to a `YYYY-MM-DD` key in that
zone and constructs 7/30-day date-key sequences from local calendar dates.

**Rationale**: The browser knows the learner's current civil time zone, while the server owns trusted
current time and retained timestamps. Date keys rather than elapsed 24-hour blocks correctly represent
DST-short and DST-long days. Built-in `Intl` support avoids a dependency for this bounded need.

**Alternatives considered**: Server-host time was rejected because it may differ from the learner's
browser. A numeric UTC offset was rejected because offsets cannot represent DST rules over the full
window. Browser current time was rejected as authoritative input. Adding Temporal or a date library was
rejected because current evergreen Node/browser `Intl` behavior is sufficient and can be isolated behind
focused date-key helpers.

## Decision 3: Define retention from effective ratings

**Decision**: Retention is `(Good + Easy) / (Hard + Good + Easy)`. Return successful and total attempt
counts with a nullable rate; zero attempts yield `null`. Produce 7-day and 30-day summaries plus 30 daily
points. Reversed events are excluded before all calculations.

**Rationale**: This definition is transparent, reproducible from existing user choices, and does not
claim more than the source data supports. Counts make small-sample rates interpretable.

**Alternatives considered**: Easy-only retention was rejected because Good is an explicit successful
recall. Scheduler stability or mastery state was rejected because those are algorithm projections, not
attempt outcomes. Treating no attempts as 0% was rejected because it falsely implies failed recall.

## Decision 4: Rank difficult cards with a minimum sample

**Decision**: Qualify cards after three effective lifetime ratings. Sort by descending Hard share,
descending latest Hard timestamp with missing values last, then ascending stable card ID; return at most
ten. Return prompt text, attempts, Hard count/share, and latest Hard timestamp, but not the answer.

**Rationale**: A minimum sample prevents one early miss from dominating. The tie-breakers are stable and
favor currently troublesome cards. Prompt-only rows remain recognizable without casually exposing the
answer.

**Alternatives considered**: Raw Hard count was rejected because heavily reviewed cards would dominate.
Recency-weighted scoring was rejected as an unexplained new algorithm. Showing all cards was rejected as
less actionable and harder to scan.

## Decision 5: Forecast from current schedules only

**Decision**: Workload uses each card's one current non-null `due_at`. `overdue` counts schedules at or
before `generatedAt`; `today` and the 7/30-day totals use local due-date keys, and the 30 daily buckets
cover today through local date +29. Unseen cards without `due_at` are excluded.

**Rationale**: Current schedules are the authoritative actionable workload. Exact-instant overdue status
and civil-date planning answer different questions, so an overdue card earlier today may appear in both
the overdue total and today's date bucket while still representing one card in one date bucket.

**Alternatives considered**: Predicting future reviews after hypothetical ratings was rejected as
speculative. Counting unseen cards was rejected because they have no committed review due time. Storing
a workload snapshot was rejected because it becomes stale whenever time advances or a rating changes.

## Decision 6: Return one read-consistent snapshot through the existing API boundary

**Decision**: Add `loadInsights(timeZone)` through the existing repository and service, backed by one
SQLite read transaction, and expose it as uncached `GET /api/study/insights?timeZone=...`. Validate the
response with Zod in the browser client.

**Rationale**: One response prevents the four insight sections from observing different moments. It
matches existing dependency direction and error handling while guaranteeing the endpoint performs no
writes.

**Alternatives considered**: Four endpoints were rejected because they add round trips and consistency
questions. Adding insights to the general state payload was rejected because collection and study views
do not need this larger historical projection. React server-only data access was rejected because the
existing client recovery and same-origin API conventions provide a clearer boundary.

## Decision 7: Use accessible, dependency-free visual summaries

**Decision**: Render compact semantic sections with explicit totals and data tables/lists as the primary
content. Use CSS-sized bars or trend marks as enhancement, with labels or accessible text for every
value. Preserve fixed chart dimensions, keyboard navigation, visible focus, 320 px layouts, and reduced
motion; add no charting library.

**Rationale**: The dataset is fixed at 30 daily points and needs no general visualization framework.
Text-first output meets accessibility requirements and remains useful if visual marks are unavailable.

**Alternatives considered**: A chart package was rejected as unnecessary dependency and bundle cost.
Canvas-only charts were rejected because semantics and responsive text access would require substantial
parallel implementation. Animation-led interpretation was rejected because motion cannot carry meaning.
