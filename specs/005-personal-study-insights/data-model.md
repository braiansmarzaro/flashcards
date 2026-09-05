# Data Model: Personal Study Insights

This feature adds no persisted entities. It reads existing cards, effective rating events, and current
card schedules, then produces one immutable response projection.

## Existing Source Entities

### Rating Event

- `id`: stable event identity
- `cardId`: reviewed card
- `rating`: `hard`, `good`, or `easy`
- `committedAt`: absolute UTC timestamp
- `reversedAt`: absolute reversal timestamp or null

Only events with `reversedAt = null` are effective. Event order and retained timestamps are never
rewritten by insight calculation.

### Card Schedule

- `cardId`: scheduled card
- `dueAt`: current absolute UTC due timestamp or null
- `algorithmId` and state: retained scheduler fields, not interpreted by insights

A null `dueAt` does not contribute to workload. Each non-null current due time contributes to one local
due-date bucket.

### Card

- `id`: stable tie-break identity
- `kind`: word/explanation or phrase/correction
- prompt fields: existing front-side content used to identify a difficult card
- answer fields: excluded from the insight response

## Derived Entities

### Insight Context

| Field | Type | Validation |
| --- | --- | --- |
| `generatedAt` | UTC timestamp | Captured once from authoritative server runtime |
| `timeZone` | string | Non-empty IANA zone accepted by `Intl.DateTimeFormat` |
| `today` | local date key | `YYYY-MM-DD` derived from `generatedAt` in `timeZone` |

The context is immutable for one calculation. All sections use the same context.

### Daily Activity

| Field | Type | Validation |
| --- | --- | --- |
| `date` | local date key | One of the trailing 30 local dates |
| `reviewCount` | integer | Nonnegative effective-event count |

Exactly 30 entries are returned in ascending date order, including zero-count dates.

### Activity Summary

| Field | Type | Validation |
| --- | --- | --- |
| `days` | `7` or `30` | Fixed supported window |
| `reviewCount` | integer | Sum of applicable `DailyActivity.reviewCount` values |
| `activeDayCount` | integer | Dates in the window with at least one review; 0 through `days` |

### Retention Measure

| Field | Type | Validation |
| --- | --- | --- |
| `successfulCount` | integer | Effective Good plus Easy count; nonnegative |
| `attemptCount` | integer | Effective Hard plus Good plus Easy count; nonnegative |
| `rate` | number or null | `successfulCount / attemptCount` in `[0, 1]`; null iff attempts are zero |

A 7-day summary, 30-day summary, and one measure for each of the 30 daily activity dates are returned.

### Difficult Card Insight

| Field | Type | Validation |
| --- | --- | --- |
| `cardId` | UUID | References an existing card |
| `prompt` | string | Non-empty existing card front; answer omitted |
| `attemptCount` | integer | At least 3 effective lifetime ratings |
| `hardCount` | integer | 0 through `attemptCount` |
| `hardRate` | number | `hardCount / attemptCount` in `[0, 1]` |
| `latestHardAt` | UTC timestamp or null | Latest effective Hard event, null when `hardCount = 0` |

The collection contains at most ten unique cards. Sort order is descending `hardRate`, descending
`latestHardAt` with null last, then ascending `cardId`.

### Daily Workload

| Field | Type | Validation |
| --- | --- | --- |
| `date` | local date key | Today through today +29 local dates |
| `dueCount` | integer | Nonnegative count of current schedules with this local due date |

Exactly 30 entries are returned in ascending date order, including zero-count dates.

### Review Workload

| Field | Type | Validation |
| --- | --- | --- |
| `overdueCount` | integer | Current schedules where `dueAt <= generatedAt` |
| `dueTodayCount` | integer | Current schedules whose local due date equals `today` |
| `next7DaysCount` | integer | Sum of daily workload for today through today +6 |
| `next30DaysCount` | integer | Sum of all 30 daily workload entries |
| `daily` | Daily Workload[] | Exactly 30 ordered entries |

An overdue schedule from before today is not in future daily buckets. A schedule due earlier today is
both overdue by instant and represented once in today's date bucket; this intentional overlap answers
separate urgency and planning questions.

### Personal Insights Snapshot

- `generatedAt` and `timeZone`
- trailing `activity.daily` and 7/30 summaries
- `retention.daily` and 7/30 measures
- zero to ten `difficultCards`
- current `workload`

## Relationships

- One card has zero or many rating events and one current schedule projection.
- Effective rating events feed activity, retention, and difficult-card results.
- Current schedules feed workload only.
- All derived entities belong to one snapshot context and are never persisted.

## State Transitions

Insights have no independent state transitions. A committed rating changes retained history and current
schedule through the existing atomic study transaction; a successful undo reverses that event and
restores schedule state. The next insight GET derives a new snapshot. Loading insights itself performs
no transition and writes no database rows.
