# Implementation Plan: FluxFlash Deep Focus Study

**Branch**: `002-deep-focus-study` | **Date**: 2026-09-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-deep-focus-study/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Extend the local-first study flow with an attributed, build-time French dataset containing at least 60
cards balanced across CEFR A1-C2. Model word-explanation and phrase-correction cards explicitly, show
CEFR as informational metadata, and initialize exactly one pristine dataset copy on first use and
confirmed fresh start. Migrate valid version-1 retained documents to version 2 without reseeding over
learner data. Keep deterministic Hard/Good/Easy, undo, formatting, accessibility, and responsive
behavior unchanged, with tests at dataset, migration, component, persistence, and browser boundaries.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.x with strict checking; React 19.2; Node.js 20+

**Primary Dependencies**: Next.js 16 App Router, React 19, Framer Motion 12, Lucide React,
`react-markdown`, `remark-gfm`, and Zod; no runtime dictionary, scraping, or language-model dependency

**Storage**: Version-2 browser-local records for typed cards, bundled dataset version, cards, and
committed session history; typed validation migrates valid version-1 documents without adding bundled
cards and initializes the pristine dataset only for absent data or confirmed fresh start

**Testing**: Vitest and React Testing Library for domain and component behavior; Playwright for critical
study, persistence, keyboard, reduced-motion, and 320-pixel viewport journeys

**Target Platform**: Current evergreen mobile and desktop browsers; touch displays at 320 CSS pixels
and wider; keyboard and pointer input; reduced-motion environments

**Project Type**: Client-rendered web application within an existing Next.js frontend

**Performance Goals**: Visible reveal/rating feedback within 500 ms for at least 95% of measured
actions; gesture animation targets 60 fps on supported devices

**Constraints**: Local-only POC with no authentication or remote synchronization; atomic committed
ratings; no executable Markdown content; keyboard parity; WCAG 2.2 AA; reduced-motion support;
five-second undo; no data loss or duplicate ratings; only redistributable open-source material with
attribution; no runtime internet access, automatic translation, scraping, language detection, or
generated definitions; correction content requires editorial review

**Scale/Scope**: One learner and one personal collection per device; three primary routes; one bundled
dataset of at least 60 cards with at least 10 per CEFR level; up to 500 total cards; one active session;
mixed-level study with display-only CEFR; no deck filtering, editing, import, export, generation, or
scheduling

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Design Gate

- **Readability and responsibility**: PASS. Session transitions, persistence, and presentation have
  named owners; components do not own reusable domain rules.
- **Explicit dependencies**: PASS. UI depends on domain operations and a narrow storage port. Domain
  code has no browser or framework dependency; dataset preparation is a build-time input rather than
  a runtime service.
- **Behavior proven by tests**: PASS. The plan includes pure unit tests, component interaction tests,
  storage boundary tests, and critical browser journeys.
- **Simplicity before abstraction**: PASS. One reducer and one storage adapter address demonstrated
  coupling; one discriminated card union and one dataset manifest cover the two verified card kinds
  without a language service, backend, repository layer, state framework, or plugin system.
- **Experience and data integrity**: PASS. Atomic ratings, validation, recovery, keyboard parity,
  visible focus, reduced motion, and viewport checks are explicit design constraints.
- **Quality gates**: PASS. Lint, strict type-check, unit/integration tests, browser tests, and production
  build are required before merge.

### Post-Design Gate

- **Readability and responsibility**: PASS. The data model gives each entity explicit invariants; the
  UI, dataset, migration, and persistence contracts assign each behavior to one boundary.
- **Explicit dependencies**: PASS. The persistence contract accepts typed documents, domain
  transitions remain framework-free, and the UI contract contains no storage mechanics.
- **Behavior proven by tests**: PASS. The quickstart maps automated domain, component, persistence,
  dataset, migration, and browser scenarios to every functional requirement, including CEFR balance,
  correction content, idempotent seeding, and pristine reset, and identifies human outcome evidence.
- **Simplicity before abstraction**: PASS. Research rejects external state management, a backend,
  indexed storage, raw HTML support, and an unbounded event architecture as unnecessary.
- **Experience and data integrity**: PASS. Contracts define atomic whole-document commits, duplicate
  input suppression, explicit recovery, semantic controls, reduced motion, and 320-pixel behavior.
- **Quality gates**: PASS. The quickstart requires lint, strict type-check, unit/integration tests,
  browser tests, and production build; no exceptions or unresolved clarifications remain.

## Project Structure

### Documentation (this feature)

```text
specs/002-deep-focus-study/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   ├── dataset.md       # Static content, provenance, licensing, and review contract
│   ├── study-ui.md      # User-visible interaction contract
│   └── persistence.md   # Retained-data boundary contract
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
frontend/
├── app/
│   ├── components/       # Presentational and interaction components
│   ├── lib/
│   │   ├── dataset/      # Static cards, provenance manifest, and initialization
│   │   ├── domain/       # Pure card/session models and transitions
│   │   └── persistence/  # Versioned validation, migration, and browser storage adapter
│   ├── study/            # Study route composition and client orchestration
│   ├── sources/          # Static Sources & Licenses route
│   └── page.tsx          # Card collection and Quick Add route
├── tests/
│   ├── integration/      # Component and persistence-boundary behavior
│   └── unit/             # Pure domain transition tests
└── e2e/                  # Critical Playwright user journeys
```

**Structure Decision**: Extend the existing `frontend/app` App Router project. Put the reviewed static
dataset and provenance manifest under `app/lib/dataset`, framework-free rules under `app/lib/domain`,
and schema migration and retained-data concerns under `app/lib/persistence`. Route orchestration stays
in existing route files and reusable UI in `app/components`. Tests mirror dataset, domain, migration,
component, and browser boundaries.

## Complexity Tracking

No constitution violations require justification.
