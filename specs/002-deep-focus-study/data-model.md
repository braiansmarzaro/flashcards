# Data Model: FluxFlash Deep Focus Study

## Modeling Rules

- Domain values are framework-free and use explicit discriminated unions for finite states.
- Persisted input is `unknown` until validated at the persistence boundary.
- All runtime identifiers are non-empty UUID strings and all timestamps are ISO 8601 UTC strings.
- Rating transitions update the queue, counters, card mastery, event, and undo snapshot atomically.
- Persisted documents carry a schema version. Version 2 is the current shape described here.
- Bundled dataset card IDs and source IDs are stable, unique identifiers committed with the dataset.

## Card

Represents one learner-created or bundled study item. Card content is a discriminated union projected
to front and back by pure rendering helpers; study-session transitions depend only on the card ID.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `id` | UUID string | Yes | Stable and unique within the collection |
| `kind` | `word-explanation` or `phrase-correction` | Yes | Discriminates the content fields below |
| `origin` | `bundled` or `learner` | Yes | Bundled cards originate from the reviewed dataset |
| `cefrLevel` | `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, or null | Yes | Non-null for bundled cards; display-only |
| `sourceIds` | string array | Yes | Non-empty and resolvable for bundled cards; empty for learner cards |
| `mastery` | `learning` or `mastered` | Yes | Easy changes it to `mastered`; undo restores the prior value |
| `createdAt` | ISO timestamp | Yes | Set once when creation succeeds |
| `updatedAt` | ISO timestamp | Yes | Advances when mutable card state changes |

### Word Explanation Content

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `term` | string | Yes | French word or short expression; trimmed length 1-20,000 characters |
| `explanation` | string | Yes | Explanation written in French; trimmed length 1-20,000 characters |

### Phrase Correction Content

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `incorrectPhrase` | string | Yes | Intentionally incorrect French phrase; trimmed length 1-20,000 characters |
| `correctedPhrase` | string | Yes | Reviewed correction; non-empty and different from `incorrectPhrase` |
| `explanation` | string | Yes | French explanation of the error; trimmed length 1-20,000 characters |
| `reviewed` | literal `true` | Yes | Required for every bundled correction card |

### Validation

- A collection has no application-defined card-count ceiling; storage and performance protections must scale independently of cardinality.
- Empty and whitespace-only content values are rejected and identify the invalid field.
- Unicode French letters and diacritics are preserved exactly through save, reload, and rendering.
- The application does not infer or validate language from card text.
- Formatting source remains plain text. Rendering interpretation never changes the stored value.
- Duplicate IDs make the persisted collection invalid rather than silently merging cards.
- Every bundled card has one CEFR level and at least one valid source reference.
- Learner-created cards are `word-explanation`, have null CEFR, and have no source references.

### Study Projection

- Word explanation front: `term`; back: `explanation`.
- Phrase correction front: `incorrectPhrase`; back: corrected phrase followed by the explanation.
- Card kind and CEFR level are visible labels; CEFR does not alter session order or transitions.

### Card Mastery Transitions

```text
learning --Easy rating--> mastered
mastered --undo Easy----> prior mastery value
```

Good and Hard do not change persistent mastery.

## Bundled Dataset

Represents the reviewed static content release used for first-use and fresh-start initialization.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `datasetVersion` | non-empty string | Yes | Changes whenever shipped cards or provenance change |
| `cards` | bundled Card array | Yes | At least 60 total and at least 10 at each A1-C2 level |
| `sources` | Source Attribution array | Yes | Every `sourceIds` value resolves exactly once |

The dataset contains both card kinds. Card IDs are deterministic within a dataset release. Dataset
validation fails on duplicate IDs, unresolved sources, incomplete correction fields, missing review,
invalid CEFR, insufficient totals, or insufficient per-level counts.

## Source Attribution

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `id` | non-empty string | Yes | Stable manifest key |
| `title` | string | Yes | Source work or page title |
| `creator` | string | Yes | Attribution party named by the source |
| `sourceUrl` | HTTPS URL | Yes | Original source or reproducible extraction page |
| `licenseName` | string | Yes | Human-readable open license name |
| `licenseUrl` | HTTPS URL | Yes | Canonical license URL |
| `snapshotDate` | ISO date | Yes | Pinned source snapshot used for curation |
| `modified` | boolean | Yes | Whether source material was adapted |
| `attributionText` | string | Yes | Text displayed in Sources & Licenses |

## Study Session

Represents one bounded review attempt over a snapshot of the collection.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `id` | UUID string | Yes | Stable for the attempt |
| `status` | `active` or `completed` | Yes | Completed is terminal |
| `startedAt` | ISO timestamp | Yes | Set when the initial queue is created |
| `completedAt` | ISO timestamp or null | Yes | Non-null exactly when status is completed |
| `startingCardIds` | UUID string array | Yes | Unique snapshot of all cards present at start |
| `queue` | UUID string array | Yes while active | Ordered remaining work; Hard may repeat an ID only over time, never simultaneously |
| `currentSide` | `front` or `back` | Yes while active | Resets to `front` after a committed rating or undo |
| `counts` | Rating Counts | Yes | Derived from non-reversed events |
| `ratingEvents` | Rating Event array | Yes | Ordered by increasing sequence |
| `undo` | Undo Opportunity or null | Yes while active | At most the latest rating; transient after reload |
| `activeTransitionId` | UUID string or null | Yes while active | Prevents concurrent commits for the current card |

### Rating Counts

| Field | Type | Rule |
| --- | --- | --- |
| `hard` | non-negative integer | Number of non-reversed Hard events |
| `good` | non-negative integer | Number of non-reversed Good events |
| `easy` | non-negative integer | Number of non-reversed Easy events |
| `mastered` | non-negative integer | Cards first changed to mastered during this session and not undone |

`completedRatings = hard + good + easy`. A Hard event increases completed ratings but leaves one card
in the queue, so completed ratings may exceed the number of starting cards.

### Session Invariants

- Every queue ID exists in `startingCardIds` and resolves to exactly one Card.
- The queue contains no duplicate IDs at one point in time.
- Only the first queue entry may be revealed or rated.
- One `activeTransitionId` can produce at most one Rating Event.
- A completed session has an empty queue, no undo opportunity, and a completion timestamp.
- Counts equal the projection of non-reversed Rating Events; they are not independently authoritative.

### Session State Transitions

```text
not-started --start(non-empty collection)--> active/front
active/front --reveal----------------------> active/back
active/back --conceal----------------------> active/front
active/* --Hard----------------------------> rotate head to tail, active/front
active/* --Good----------------------------> remove head, active/front
active/* --Easy----------------------------> master and remove head, active/front
active/* --undo before deadline------------> restore pre-rating snapshot, active/front
active/* --last removal--------------------> completed
not-started --start(empty collection)------> empty-state (no session created)
```

Ratings are accepted from either side because visible controls and gesture input remain available; the
answer does not have to be revealed first.

## Rating Event

Represents one committed learner decision.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `id` | UUID string | Yes | Also used as the transition idempotency key |
| `sessionId` | UUID string | Yes | Matches the owning session |
| `cardId` | UUID string | Yes | Matches the queue head at commit time |
| `rating` | `hard`, `good`, or `easy` | Yes | Closed set |
| `sequence` | positive integer | Yes | Unique and strictly increasing per session |
| `committedAt` | ISO timestamp | Yes | Set at successful commit |
| `reversedAt` | ISO timestamp or null | Yes | Non-null only after successful undo |

A reversed event remains in history for deterministic reconstruction but is excluded from counts.

## Undo Opportunity

Transient snapshot for reversing only the latest committed rating.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `ratingEventId` | UUID string | Yes | Must identify the latest non-reversed event |
| `expiresAt` | ISO timestamp | Yes | Exactly five seconds after commit |
| `queueBefore` | UUID string array | Yes | Queue immediately before the rating |
| `countsBefore` | Rating Counts | Yes | Counts immediately before the rating |
| `cardMasteryBefore` | mastery value | Yes | Mastery immediately before the rating |

Undo succeeds only when invoked before `expiresAt` and before another rating starts. The snapshot is not
restored after reload; the latest committed queue and card state remain authoritative.

## Session Summary

Immutable projection retained when a session completes.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `sessionId` | UUID string | Yes | References the completed session |
| `startedAt` | ISO timestamp | Yes | Copied from the session |
| `completedAt` | ISO timestamp | Yes | Completion time |
| `startingCardCount` | non-negative integer | Yes | Size of the initial snapshot |
| `counts` | Rating Counts | Yes | Final non-reversed totals |

## Persisted Study Document

The single logical retained-data unit.

| Field | Type | Required | Rules |
| --- | --- | ---: | --- |
| `schemaVersion` | literal `2` | Yes | Current persisted schema |
| `seededDatasetVersion` | string or null | Yes | Current pristine seed version, or null after version-1 migration |
| `cards` | Card array | Yes | Unique IDs; no fixed cardinality limit |
| `activeSession` | persisted active session or null | Yes | Stores committed queue, events, and counts; omits transient undo and transition lock |
| `sessionHistory` | Session Summary array | Yes | Completion order; session IDs unique |

### Relationships

```text
Persisted Study Document
├── contains 0..n Cards
├── contains 0..1 active Study Session
└── contains 0..n Session Summaries

Bundled Dataset 1 ── contains 60..n bundled Cards
Bundled Dataset 1 ── contains 1..n Source Attributions
Bundled Card n ── references 1..n Source Attributions

Study Session 1 ── contains 0..n Rating Events
Study Session n ── references 1..n Cards by stable ID
Undo Opportunity 1 ── reverses 1 latest Rating Event
Session Summary 1 ── projects 1 completed Study Session
```

## Recovery Result

The persistence boundary returns one of:

- `ready`: validated version 2 document.
- `migrated`: valid version 1 converted to version 2 without dataset injection.
- `empty`: no retained document exists; initialize one pristine current dataset copy.
- `unsupported-version`: data exists with an unknown schema version; retain raw data and offer fresh
  start.
- `invalid`: malformed or invariant-breaking data; retain raw data and offer fresh start.
- `unavailable`: persistence cannot be read or written; continue in-memory and disclose that changes
  will not survive departure.

## Version 1 to Version 2 Migration

- Preserve every card ID, content value, mastery value, and timestamp.
- Map each version-1 card to `word-explanation`, `origin: learner`, `cefrLevel: null`, and no sources.
- Preserve active queue references, events, counts, and session history unchanged.
- Set `seededDatasetVersion` to null and do not append bundled cards.
- Validate the complete version-2 result before replacing the version-1 retained value.
