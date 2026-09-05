# Contract: Scheduled Study API

## Boundary

Existing same-origin `/api/study` JSON endpoints remain uncached and run in the Node runtime. Zod
validates all requests and responses. Server time and retained preferences own eligibility; clients do
not submit due counts, local dates, schedule state, or calculated intervals.

## Study State

`GET /api/study/state` retains cards, progress, active session, latest summary, server time, and legacy
import eligibility. It replaces ambiguous `dueCardCount` with:

```json
{
  "dueReviewCount": 7,
  "availableNewCount": 3,
  "sessionCardCount": 10,
  "nextReviewAt": "2026-09-05T08:30:00.000Z",
  "preferences": {
    "dailyNewCardLimit": 10,
    "timeZone": "America/Sao_Paulo",
    "updatedAt": "2026-09-04T12:00:00.000Z"
  }
}
```

- `dueReviewCount` counts non-New cards with `dueAt <= serverNow`.
- `availableNewCount` is the lesser of unseen cards and today's remaining allowance.
- `sessionCardCount` is their sum for a newly created regular session.
- `nextReviewAt` is the earliest future due review, or null when none exists.
- Raw scheduler state remains server-side. Card progress exposes `dueAt`, state, and a display-safe
  next-review projection but not stability, difficulty, weights, or internal rating values.

## Initialize Local Preferences

### `POST /api/study/preferences/initialize`

Accepts the browser's IANA time zone once:

```json
{
  "commandId": "00000000-0000-4000-8000-000000000001",
  "timeZone": "America/Sao_Paulo"
}
```

If preferences already exist, exact replay returns them and a different initialization request returns
the authoritative retained preferences without replacing them. Invalid or unavailable zones return
`400 INVALID_REQUEST`. The default daily new-card limit is 10.

## Update Study Preferences

### `PUT /api/study/preferences`

```json
{
  "commandId": "00000000-0000-4000-8000-000000000002",
  "dailyNewCardLimit": 20
}
```

The limit is an integer from 0 through 100. Success returns authoritative Study State. Exact replay is
idempotent; changed input with the same command ID returns `409 COMMAND_CONFLICT`. Updating a limit does
not mutate an active session or remove existing Daily Introduction rows.

## Start Scheduled Session

### `POST /api/study/sessions`

The existing `{ commandId }` request is unchanged. Before creating the session, the server calculates
the retained local date, due reviews, and remaining new allowance. It atomically creates the session
snapshot, queue, and Daily Introduction rows.

Success returns `201` and authoritative Study State. If no due or allowed New card exists, return:

```json
{
  "error": {
    "code": "NO_CARDS_DUE",
    "message": "There are no cards available for this review session.",
    "issues": []
  },
  "state": {}
}
```

The safe state contains counts and `nextReviewAt` so the client can render the caught-up view. An
existing active session still returns `409 ACTIVE_SESSION_EXISTS` with resumable state.

## Rate Scheduled Card

### `POST /api/study/sessions/{sessionId}/ratings`

The existing `{ commandId, cardId, rating }` request remains unchanged. Application ratings map to the
scheduler only inside the domain adapter:

| Application rating | Scheduler meaning | Queue behavior |
| --- | --- | --- |
| `hard` | Failed recall / Again | Return once at the queue tail |
| `good` | Successful recall / Good | Remove from current queue |
| `easy` | Easy recall / Easy | Remove from current queue |

The rating transaction atomically records the event and schedule before-values, calculates and stores
the new schedule, changes progress and queue, and completes the session if empty. The response retains
`serverNow` and `undoExpiresAt` and includes display-safe next-review feedback for the rated card.

## Undo Scheduled Rating

### `POST /api/study/sessions/{sessionId}/undo`

The existing request and five-second server deadline remain unchanged. Success restores the exact
prior due time, scheduler ID/state, progress, queue, and completion status from retained before-values.
It never asks the current scheduler version to infer an inverse transition.

## Errors and Safety

Existing safe error envelopes and status mapping remain in force, with these scheduling cases:

| Status | Code | Meaning |
| --- | --- | --- |
| `400` | `INVALID_REQUEST` | Invalid limit or IANA time zone |
| `409` | `NO_CARDS_DUE` | No due review or permitted New card |
| `409` | `COMMAND_CONFLICT` | Reused mutation ID with changed input |
| `500` | `SCHEDULE_UNAVAILABLE` | State validation or history reconstruction failed |

No error includes raw scheduler JSON, rating history, card content, SQL, filesystem paths, or stack
traces. Failed migration, session creation, rating, undo, or settings updates leave the last committed
state intact.

## Contract Tests

- State counts distinguish due reviews, available New cards, future reviews, and active sessions.
- Preference initialization validates IANA zones and cannot silently change an existing zone.
- Limit updates accept 0 and 100, reject values outside the range, and are idempotent.
- Session creation uses server time and retained zone, prioritizes due reviews, and records introductions.
- Rating mapping preserves application values while producing validated scheduler transitions.
- Undo restores exact schedule before-values after active and completed-session ratings.
- Unsupported scheduler state reconstructs from effective history or fails without mutation.
- Browser bundles contain neither SQLite nor raw scheduler persistence modules.
