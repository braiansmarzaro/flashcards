# Contract: Personal Insights API

## Boundary

`GET /api/study/insights` is a same-origin, uncached, read-only Next.js Node-runtime endpoint. It uses the
existing study service and SQLite repository. It never accepts card content, client time, metric values,
or mutation identifiers and performs no retained writes.

## Request

```http
GET /api/study/insights?timeZone=America%2FSao_Paulo
Accept: application/json
```

`timeZone` is required and must be one non-empty IANA time-zone identifier accepted by the server's
`Intl.DateTimeFormat`. The server captures the authoritative current instant after validation.

## Success Response

Status: `200 OK`

```json
{
  "generatedAt": "2026-09-04T12:00:00.000Z",
  "timeZone": "America/Sao_Paulo",
  "activity": {
    "last7Days": { "days": 7, "reviewCount": 18, "activeDayCount": 4 },
    "last30Days": { "days": 30, "reviewCount": 61, "activeDayCount": 13 },
    "daily": [
      { "date": "2026-08-06", "reviewCount": 0 },
      { "date": "2026-09-04", "reviewCount": 5 }
    ]
  },
  "retention": {
    "last7Days": { "successfulCount": 14, "attemptCount": 18, "rate": 0.7777777778 },
    "last30Days": { "successfulCount": 49, "attemptCount": 61, "rate": 0.8032786885 },
    "daily": [
      { "date": "2026-08-06", "successfulCount": 0, "attemptCount": 0, "rate": null },
      { "date": "2026-09-04", "successfulCount": 4, "attemptCount": 5, "rate": 0.8 }
    ]
  },
  "difficultCards": [
    {
      "cardId": "11111111-1111-4111-8111-111111111111",
      "prompt": "serendipity",
      "attemptCount": 5,
      "hardCount": 3,
      "hardRate": 0.6,
      "latestHardAt": "2026-09-03T14:00:00.000Z"
    }
  ],
  "workload": {
    "overdueCount": 3,
    "dueTodayCount": 5,
    "next7DaysCount": 17,
    "next30DaysCount": 42,
    "daily": [
      { "date": "2026-09-04", "dueCount": 5 },
      { "date": "2026-10-03", "dueCount": 1 }
    ]
  }
}
```

The example abbreviates fixed arrays. Actual `activity.daily`, `retention.daily`, and `workload.daily`
contain exactly 30 ascending local dates. Rates are raw numbers in `[0, 1]`; display rounding belongs to
the UI. All counts are nonnegative integers. `difficultCards` contains at most ten entries and never
includes answer content.

`overdueCount` uses `dueAt <= generatedAt`. Date buckets use the local due date. A card overdue earlier
on the current local date therefore contributes to both `overdueCount` and today's one date bucket, but
never to two date buckets.

## Errors

### Invalid time zone

Status: `400 Bad Request`

```json
{
  "error": {
    "code": "INVALID_TIME_ZONE",
    "message": "Choose a valid local time zone.",
    "issues": [{ "path": "timeZone", "message": "The time zone is not supported." }]
  }
}
```

No database query runs for an invalid zone.

### Retained data unavailable

Status: `503 Service Unavailable`

Uses the existing safe study error envelope. It does not expose SQL, paths, stack traces, card answers,
or a partial snapshot. The insights page distinguishes this state from valid zero-valued sections and
provides the existing recovery path where applicable.

## Consistency and Side Effects

- The repository reads effective rating events, cards, and current schedules in one SQLite read
  transaction.
- `generatedAt` is captured once; all windows and overdue checks use that instant.
- Reversed events are excluded before activity, retention, and difficulty projection.
- The response is not HTTP-cached; a GET after rating or undo observes the newly committed state.
- The operation inserts, updates, and deletes zero rows and cannot change an active session.
