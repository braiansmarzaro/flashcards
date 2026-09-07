# FluxFlash

FluxFlash is a local-first French study app. Its bundled `2026.09.2` release contains 126 French-only cards across CEFR A1-C2, including a 76-card DELF B2 preparation deck. The B2 cards reinforce argumentation, grammar, document analysis, synthesis, formal writing, oral presentation, and interaction.

## Local Setup

Requires Node.js 20 or newer and npm.

```powershell
npm install
npx playwright install chromium
$env:FLUXFLASH_DB_PATH = Join-Path $PWD "data/study.sqlite"
npm run dev
```

Open `http://localhost:3000`. The Next.js Node runtime stores cards, progress, sessions, and review
history in the configured local SQLite file. The path must be on a writable local filesystem; network
shares are unsupported. No account or separate backend is required.

## Validation

```powershell
npm run lint
npm run typecheck
npm run test:dataset
npm run test
npm run test:e2e
npm run build
```

`npm run test:dataset` checks card totals, CEFR balance, stable IDs, correction review, source resolution, HTTPS links, and license metadata. The complete spaced-repetition scenarios are in `../specs/004-local-spaced-repetition/quickstart.md`.

## Spaced Repetition

Reviews use the pinned `ts-fsrs` 5.4.2 implementation under the persisted scheduler identity
`fsrs-6-v1`. Scheduling targets 90% retention, disables fuzz, caps intervals at 36,500 days, and uses
one 10-minute learning and relearning step. The learner-facing choices remain Hard, Good, and Easy.
Hard intentionally maps to FSRS Again, so the card returns once in the current session; Good and Easy
leave the current queue. The app stores each schedule transition and immutable rating event locally.
Undo is available for five seconds and restores the exact prior schedule, queue, and session status.

Due reviews always precede New cards. The daily New-card limit accepts 0 through 100 and defaults to
10. Changing it does not rewrite an active session. Allowance is counted by local calendar date in the
browser's validated IANA time zone, survives restarts, and resets at local midnight, including across
daylight-saving transitions. Each card can be introduced only once.

Next-review feedback uses the server timestamp returned with authoritative state, avoiding incorrect
relative labels when the browser clock differs. Near reviews use relative days; later reviews use a
calendar date and time.

## Offline Data

The bundled cards and attribution manifest are static application data. First use applies versioned,
checksum-verified migrations and seeds one pristine copy; ordinary loads never merge bundled content.
Existing version-2 browser data is copied into an eligible pristine database and removed from browser
storage only after IDs and counts verify.

Migration 004 adds the singleton study preference and one-time daily introduction records. On startup,
missing, provisional, unsupported, or malformed schedule projections are reconstructed transactionally
from ordered rating events that have not been reversed. Unreviewed cards fall back to New schedules.
Reconstruction does not rewrite rating history, and any validation or interruption rolls back every
projection update. An unreadable live projection produces the recovery screen rather than exposing raw
scheduler state to the browser.

SQLite uses foreign keys, a bounded busy timeout, and WAL when the bundled engine includes the required
WAL safety fix. A confirmed fresh start first creates an integrity-checked
`*.backup.sqlite` beside the configured database; backup failure cancels reset. Database open,
migration, checksum, integrity, lock, and write failures are surfaced without automatic replacement.

The in-app **Sources & Licenses** route remains available offline. It records the pinned Wiktionary/Kaikki snapshot date, creator credit, source and CC BY-SA 4.0 links, and how the material was modified. External links naturally require connectivity when followed.

Definitions are adapted French Wiktionary content distributed under CC BY-SA 4.0. Correction exercises and explanations were written and reviewed for FluxFlash.
