# Quickstart: Validate Personal Study Insights

## Prerequisites

- Node.js 20+
- Dependencies installed in `frontend/`
- A writable temporary location for `FLUXFLASH_DB_PATH`
- Feature `004-local-spaced-repetition` implemented so effective ratings and current due times exist

Run commands from `frontend/`.

## Automated Validation

### Focused domain and boundary checks

```powershell
npm test -- tests/unit/personal-insights.test.ts tests/integration/sqlite-personal-insights.test.ts tests/integration/personal-insights-api.test.ts
```

Expected outcomes:

- trailing 7/30 local-date windows include exact boundary instants and survive DST transitions;
- reversed ratings are absent from activity, retention, and difficulty;
- zero attempts produce a null retention rate;
- three-attempt qualification and deterministic difficult-card ties match [data-model.md](data-model.md);
- workload separates overdue instants from 30 local-date buckets without duplicate buckets;
- invalid time zones fail before repository access;
- repeated insight reads make no database changes.

### UI and accessibility checks

```powershell
npm test -- tests/integration/personal-insights-page.test.tsx tests/integration/personal-insights-accessibility.test.tsx
```

Expected outcomes:

- loading, populated, no-activity, insufficient-difficulty-data, no-workload, and unavailable states are
  distinguishable;
- every charted value has visible or assistive text and does not rely on color or motion;
- the difficult-card list exposes prompts and counts but not answers;
- keyboard focus and reduced-motion behavior match existing collection and study journeys.

### Browser journey

```powershell
npx playwright test e2e/personal-insights.spec.ts
```

Expected outcomes:

- the collection page opens insights and can return without disturbing an active study session;
- rating and undo followed by refresh update all affected values;
- the page remains readable at 320 px and desktop widths;
- retained rating, schedule, queue, preference, and summary row counts/values are unchanged by reads.

### Repository-wide quality gates

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

All commands must pass before merge.

## Manual Contract Check

Start the development server with an isolated database:

```powershell
$env:FLUXFLASH_DB_PATH = Join-Path $env:TEMP "fluxflash-insights.sqlite"
npm run dev
```

Open `http://localhost:3000`, complete ratings with Hard, Good, and Easy, then open
`http://localhost:3000/insights`.

For direct inspection, use the endpoint defined in [contracts/insights-api.md](contracts/insights-api.md):

```powershell
Invoke-RestMethod "http://localhost:3000/api/study/insights?timeZone=America%2FSao_Paulo"
```

Verify that:

1. `generatedAt` is a UTC timestamp and the response echoes the validated time zone.
2. Each daily array has 30 ascending local dates, including zero-valued dates.
3. The 7-day values equal the final seven daily entries and 30-day values equal all entries.
4. Retention is successful Good/Easy attempts divided by all effective attempts, or null with no attempts.
5. Difficult cards have at least three attempts, stable ordering, and no answer content.
6. Workload contains current schedules only; overdue and today may overlap only for a card due earlier today.
7. Refreshing the endpoint does not alter collection, active-session, or subsequent study behavior.

Stop the server and remove the temporary database after validation.
