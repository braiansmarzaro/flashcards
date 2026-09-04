# Contract: Study API

## Boundary

Endpoints are same-origin under `/api/study`, run in the Next.js Node runtime, accept and return JSON,
and are uncached. Zod validates request bodies before application services run. Errors never include
card content, SQL, filesystem paths, or stack traces.

## Progress Shape

```json
{
  "mastery": "learning",
  "lastRating": "good",
  "lastRatedAt": "2026-09-03T12:00:00.000Z",
  "elapsedSinceLastRatingMs": 4500,
  "reviewCount": 3
}
```

The three last-rating values are null for a never-rated card. Elapsed time is calculated from server
time and is never accepted from the client.

## Endpoints

### `GET /api/study/state`

Returns collection summary, active session when present, latest completed summary, `serverNow`, and
`legacyImportEligible`. An active session includes current card, up to two previews, remaining count,
derived totals, and an unexpired undo opportunity.

### `POST /api/study/cards`

Accepts `{ commandId, term, explanation }`. Creates one learner word-explanation card and pristine
progress row. Returns `201` and the committed card. Exact replay returns the original result; changed
content with the same command ID conflicts.

### `POST /api/study/sessions`

Accepts `{ commandId }`. Starts a session over every current card and returns `201`. Empty collection
returns `409 EMPTY_COLLECTION`; an existing active session returns `409 ACTIVE_SESSION_EXISTS` plus
that session for resumption.

### `POST /api/study/sessions/{sessionId}/ratings`

Accepts `{ commandId, cardId, rating }`, where rating is `hard`, `good`, or `easy`. Returns authoritative
session/completion state, changed progress, `serverNow`, and `undoExpiresAt`. Exact replay never creates
another event. Stale card/session input returns `409 STALE_SESSION_STATE` plus safe current state.

### `POST /api/study/sessions/{sessionId}/undo`

Accepts `{ commandId, ratingEventId }`. Returns restored session and progress. Expired, reversed, or
non-latest events return `409 UNDO_UNAVAILABLE` without mutation.

### `POST /api/study/imports/legacy`

Accepts `{ commandId, document }`, where the document satisfies the complete baseline version-2
schema. Returns imported card IDs, event/session counts, and completion state. It runs only while
eligible; exact retry is idempotent and later/different imports return `409 IMPORT_NOT_ELIGIBLE`.

### `POST /api/study/fresh-start`

Accepts a command ID and recovery confirmation token. The service backs up existing database state,
initializes one pristine dataset, and returns ready state. It is unavailable outside recovery state.

## Status and Error Envelope

| Status | Meaning |
| --- | --- |
| `200` / `201` | Committed success or exact replay |
| `400` | Invalid JSON or fields |
| `404` | Referenced session/event absent |
| `409` | Valid request conflicts with authoritative state |
| `413` | Request exceeds content/import ceiling |
| `500` | Database unavailable, migration failed, or transaction failed |

```json
{
  "error": {
    "code": "STALE_SESSION_STATE",
    "message": "The study session changed. Reloaded the current card.",
    "issues": []
  },
  "state": null
}
```

`state` is present only when it is safe to return authoritative state.

## Concurrency and Time

- Client controls lock while a command is pending; database constraints remain the correctness boundary.
- Command IDs are unique across mutations and retained with operation/payload identity.
- Rating order and undo use server-assigned time. Client countdowns correct against `serverNow`.
- Mutation responses use `Cache-Control: no-store`; clients do not synthesize durable success.

## Contract Tests

- Malformed and oversized requests fail before repository access.
- Exact replay is idempotent; command reuse with different input conflicts.
- Concurrent ratings for one queue head commit at most one event.
- Errors map to documented status and safe envelopes.
- Elapsed time is null before rating and increases under an injected clock.
- Browser bundles contain neither the native driver nor server modules.
