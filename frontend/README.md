# FluxFlash

FluxFlash is a local-first French study app. Its bundled `2026.09.1` release contains 60 French-only cards balanced across CEFR A1-C2: eight word explanations and two reviewed phrase corrections per level.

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

`npm run test:dataset` checks card totals, CEFR balance, stable IDs, correction review, source resolution, HTTPS links, and license metadata. The complete manual and automated scenarios are in `../specs/002-deep-focus-study/quickstart.md`.

## Offline Data

The bundled cards and attribution manifest are static application data. First use applies versioned,
checksum-verified migrations and seeds one pristine copy; ordinary loads never merge bundled content.
Existing version-2 browser data is copied into an eligible pristine database and removed from browser
storage only after IDs and counts verify.

SQLite uses foreign keys, a bounded busy timeout, and WAL when the bundled engine includes the required
WAL safety fix. A confirmed fresh start first creates an integrity-checked
`*.backup.sqlite` beside the configured database; backup failure cancels reset. Database open,
migration, checksum, integrity, lock, and write failures are surfaced without automatic replacement.

The in-app **Sources & Licenses** route remains available offline. It records the pinned Wiktionary/Kaikki snapshot date, creator credit, source and CC BY-SA 4.0 links, and how the material was modified. External links naturally require connectivity when followed.

Definitions are adapted French Wiktionary content distributed under CC BY-SA 4.0. Correction exercises and explanations were written and reviewed for FluxFlash.
