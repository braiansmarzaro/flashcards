# Validation: Local SQLite Study Persistence

## Automated Evidence

- ESLint, strict TypeScript, all 77 Vitest tests across 23 files, and the production build passed on
  2026-09-04.
- The complete Playwright run passed all 21 desktop/mobile tests against the production build,
  including persistence, import,
  recovery, keyboard/reduced-motion accessibility, mixed-rating, undo, and both performance journeys.
- Temporary-file repository tests verify migrations, checksums, foreign keys, integrity, command replay,
  conflict handling, transaction rollback, restart retention, timing history, undo, import, and backup.
- Browser tests retain the baseline keyboard, reduced-motion, gesture, Markdown, undo, and 320-pixel
  journeys while adding SQLite persistence, history, migration, and target-scale performance journeys.
- Browser-boundary coverage prevents `better-sqlite3` and server repository imports from client entries.

## Scope Confirmation

The implementation stores absolute UTC review timestamps and ordered outcomes. It does not calculate
due dates, intervals, ease, stability, difficulty, or select a spaced-repetition algorithm. Every new
session includes all current cards, and ordinary startup does not merge removed bundled cards back
into an initialized database.