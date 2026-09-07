# Validation: Personal Study Insights

**Date**: 2026-09-07

**Environment**: Windows, Node.js 24.14.1, npm 11.13.0, Next.js 16.2.4, Chromium through Playwright.

## Automated Validation

| Check | Result | Evidence |
| --- | --- | --- |
| Focused domain, SQLite, and API | PASS | 3 files, 11 tests, 9.59 s |
| Insights UI and accessibility | PASS | 2 files, 6 tests, 10.23 s |
| Personal-insights browser journey | PASS | 2 projects, 52.3 s |
| Lint | PASS | No diagnostics |
| Strict typecheck | PASS | No diagnostics |
| Full Vitest suite | PASS | 35 files, 130 tests, 43.94 s |
| Full Playwright suite | PASS | 30 tests, 4.9 min |
| Production build | PASS | `/insights` and dynamic `/api/study/insights` emitted |
| Target-scale insight benchmark | PASS | 500 cards, 10,000 events, 20 uncached reads; at least 95% below 500 ms; arrays bounded to 30/30/10/30 |

The first full Vitest attempt had one existing SQLite migration reopen test exceed its 5 s timeout
under concurrent test load. That test passed alone in 969 ms, and the complete suite then passed all
130 tests without warnings. No exception was approved or required.

The production build reported the existing Turbopack NFT tracing warning from `next.config.ts`; the
build completed successfully.

## Live Contract Check

An isolated development server used `%TEMP%/fluxflash-insights-validation.sqlite` on port 3011. The
temporary database and sidecar files were removed afterward.

- Valid `America/Sao_Paulo` requests returned 200 with an authoritative UTC `generatedAt` and echoed
  time zone. Warm request application times were 9-17 ms after initial compilation.
- Activity, retention, and workload each returned exactly 30 ascending local dates. Seven-day activity
  equaled the final seven points and 30-day activity equaled the complete activity series.
- Zero attempts returned `rate: null`; difficult cards were limited to ten and contained no answer,
  explanation, or corrected-phrase fields.
- Invalid `Mars/Olympus` returned 400 with `INVALID_TIME_ZONE` in 8-9 ms of application time.
- Before and after repeated GETs, row counts remained identical: 0 rating events, 110 cards, 110 card
  progress rows, 0 sessions, 0 queue rows, and 0 preference rows.

The Playwright journey additionally verified collection navigation, active-session preservation,
rating/undo refresh, answer concealment, retained-row invariance, reduced motion, desktop rendering,
and no horizontal overflow at 320 px.
