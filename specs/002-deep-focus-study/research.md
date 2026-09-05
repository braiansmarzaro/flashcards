# Phase 0 Research: FluxFlash Deep Focus Study

## 1. Session State Ownership

**Decision**: Model an active study session with a framework-free reducer and explicit commands for
flip, rate, undo, and undo expiry. React owns orchestration only and dispatches commands to the reducer.

**Rationale**: Hard queue rotation, Easy mastery, counters, duplicate-input protection, and undo must
change atomically. A pure reducer makes every transition deterministic and directly testable while
removing reusable rules from the study page.

**Alternatives considered**:

- Multiple React state hooks: matches the prototype but permits queue, counters, and persistence to
  diverge across asynchronous updates.
- External state library: adds a dependency and abstraction without a demonstrated cross-route state
  problem.

## 2. Retained Data Format and Validation

**Decision**: Store a versioned document containing cards and completed session summaries. Validate
unknown retained values with Zod at the adapter boundary. On invalid data, return a typed recovery
result and preserve the unreadable raw value until the learner explicitly chooses a fresh start.

**Rationale**: Browser-retained data is untrusted and can be old, malformed, or manually changed.
Schema validation prevents invalid values from entering domain code, while a version field enables
future migration. Keeping recovery explicit avoids silently replacing user-created content with sample
cards.

**Alternatives considered**:

- Type assertions after JSON parsing: provide no runtime safety and violate the constitution's trust
  boundary rule.
- Hand-written property checks: avoid a dependency but duplicate nested validation logic and produce
  poorer error paths.
- Indexed storage: supports larger and transactional datasets but is unnecessary for hundreds of small
  text cards in this POC.

## 3. Commit and Undo Semantics

**Decision**: Treat rating as one reducer transaction that records a snapshot sufficient to reverse the
latest transition. Persist the committed result immediately. Keep the undo deadline in state; if undo
occurs before expiry, apply the inverse transition and persist that new committed state. On reload,
restore only the latest committed state and do not restore an in-progress animation.

**Rationale**: This gives the learner atomic behavior and makes reload semantics explicit. A transition
identifier lets the UI ignore a second input while the same card rating is being committed.

**Alternatives considered**:

- Delay persistence for five seconds: risks losing a valid rating when the page closes during the undo
  window.
- Retain a full unbounded event log: offers audit history but is disproportionate to the baseline and
  complicates migration and storage.

## 4. Safe Card Formatting

**Decision**: Render card text with `react-markdown` and `remark-gfm`, disabling raw HTML. Limit the
visible contract to bold, italic, inline code, and fenced code blocks; do not add raw-HTML or automatic
external-content plugins.

**Rationale**: A maintained parser handles Markdown structure more reliably than regular expressions.
Raw HTML is not rendered, satisfying the no-active-content requirement while supporting the specified
formatting set.

**Alternatives considered**:

- Custom string replacement: fails on nesting and escaping and creates an avoidable security surface.
- Raw HTML support with sanitization: broadens the contract and dependency surface without user value
  in this baseline.

## 5. Test Stack and Coverage Boundaries

**Decision**: Use Vitest with jsdom, React Testing Library, and `@testing-library/user-event` for unit
and component-integration tests. Use Playwright for critical cross-route, persistence, keyboard,
reduced-motion, simultaneous-input, and 320-pixel viewport journeys. Every Jest-compatible
`it()`/`test()` body starts with `expect.hasAssertions()` or `expect.assertions(n)`.

**Rationale**: Vitest fits the existing TypeScript module setup and gives fast reducer tests. Testing
Library asserts accessible behavior rather than component internals. Playwright validates actual
browser storage, input, animation preferences, and responsive layout.

**Alternatives considered**:

- Jest: mature, but requires more transformation configuration for the current module-oriented setup.
- Browser tests only: too slow and imprecise for exhaustive queue invariants.
- Unit tests only: cannot verify focus, storage reload, gestures, or viewport behavior.

## 6. Client Boundaries

**Decision**: Keep routes server-renderable where possible and place browser storage, vibration,
gestures, timers, and reducer orchestration in narrow client components. Domain and schema modules stay
free of React and browser globals.

**Rationale**: This preserves explicit dependency direction and limits hydration-sensitive code. It
also lets domain and persistence validation run in isolation.

**Alternatives considered**:

- Make each route one large client component: simplest initially but repeats the current coupling and
  expands the browser-only surface.
- Introduce a backend API: conflicts with the local-only baseline and adds deployment and failure modes.

## 7. Motion, Haptics, and Accessible Feedback

**Decision**: Use Framer Motion's reduced-motion signal to replace deck, flip, swipe, sparkle, and pulse
movement with immediate or short opacity state changes. Use vibration only as a guarded enhancement.
Every action also has persistent visual or textual feedback, visible keyboard focus, and a semantic
button equivalent.

**Rationale**: The interaction remains understandable when motion, vibration, gestures, or color are
unavailable. This directly satisfies keyboard parity and WCAG-oriented constitution gates.

**Alternatives considered**:

- CSS media queries alone: useful for styling but do not centrally govern gesture and programmatic
  animation behavior.
- Disable all animation globally: meets reduced-motion needs but discards the intended tactile
  experience for learners who permit motion.

## 8. Performance and Collection Scale

**Decision**: Load and validate the collection once at route initialization, update only the active
session document on a rating, and render only the current card plus two upcoming cards. Do not impose a
card-count ceiling; retain 500 cards as a performance benchmark and cap card sides at 20,000 characters.

**Rationale**: A benchmark provides a stable performance target without making valid collections fail as
the bundled dataset grows. Rendering three study cards preserves the required stack without scaling that
DOM work with collection size.

**Alternatives considered**:

- No explicit limits: leaves performance and oversized-input behavior untestable.
- Virtualized card list: does not fit a three-card stack and adds unnecessary complexity.

## 9. French Explanation Content Profile

**Decision**: Represent learner-created items as word-explanation cards. Bundled items use an explicit
`word-explanation` or `phrase-correction` discriminator. Rendering helpers project each type to the
existing front/back study interaction while preserving structured correction and explanation fields.

**Rationale**: Queue and rating behavior remain card-type agnostic, but correction cards must prove
that a corrected phrase and explanation both exist. Structured fields make that invariant testable.
Rendering projection prevents the session reducer from branching on educational content type.

**Alternatives considered**:

- Keep only generic `front` and `back`: cannot validate correction-card completeness or express card
  kind and CEFR metadata safely.
- Call a translation or language-model service: introduces network, privacy, quality, and availability
  concerns that conflict with the local-only baseline.
- Reject text that does not appear French: language detection is unreliable for short words and would
  reject valid names, loanwords, and concise definitions.

## 10. Dataset Source and Licensing

**Decision**: Curate French terms and definition material from a pinned French Wiktionary snapshot,
using Wiktextract/Kaikki JSONL as the extraction channel. Store source page URLs, snapshot date,
license URL, attribution text, and modification status in a static provenance manifest. Distribute the
adapted dataset under CC BY-SA 4.0 and expose a static Sources & Licenses view. Exclude imported
quotations and examples unless their individual redistribution terms have been verified.

**Rationale**: Kaikki publishes reproducible machine-readable Wiktionary extracts with glosses and
source metadata. Wiktionary permits redistribution and adaptation under CC BY-SA 4.0, which requires
credit, a license link, modification notice, and ShareAlike distribution. A pinned snapshot and
per-source manifest make review repeatable and keep runtime fully offline.

**Alternatives considered**:

- Fetch Kaikki or Wiktionary at runtime: conflicts with offline behavior and makes shipped content
  change outside review.
- FLELex for CEFR labels: offers A1-C2 lexical frequencies but is CC BY-NC-SA 4.0; the NonCommercial
  restriction is incompatible with the feature's unrestricted redistribution requirement.
- Copy example quotations from dictionary entries: individual quotations may carry separate rights;
  correction phrases are authored and reviewed for this dataset instead.

## 11. CEFR and Correction Editorial Workflow

**Decision**: Assign one A1-C2 level to each bundled card through editorial review against documented
CEFR difficulty guidance. Author intentionally incorrect phrases, corrected phrases, and French error
explanations in the dataset; require a completed review marker and at least one supporting source
reference before release. CEFR remains display-only and never affects queue order or rating rules.

**Rationale**: This avoids deriving shipped labels from a restricted third-party database and avoids
presenting scraped mistakes as pedagogically valid. Static validation can prove level balance,
structured correction completeness, source resolution, and review completion.

**Alternatives considered**:

- Infer CEFR automatically from frequency: adds an opaque classifier and does not guarantee
  pedagogical suitability.
- Treat internet examples as possibly wrong without review: undermines learner trust and violates the
  clarified requirement.
- Filter sessions by CEFR: explicitly rejected by clarification; all levels remain mixed.

## 12. Schema Migration and Dataset Initialization

**Decision**: Introduce persisted schema version 2 with typed card content, origin, optional CEFR, and
`seededDatasetVersion`. Migrate valid version-1 cards to learner-origin word-explanation cards with no
CEFR and set `seededDatasetVersion` to null. Do not inject bundled cards during migration. Initialize
the current pristine dataset only when storage is absent or after explicit fresh-start confirmation.

**Rationale**: Existing learner data must not be silently expanded or overwritten. The explicit seed
version, deterministic bundled card IDs, and whole-document replacement make first use and reset
idempotent while preserving ordinary reload state exactly.

**Alternatives considered**:

- Seed during every load when bundled IDs are missing: would restore or duplicate content against the
  learner's retained state.
- Keep schema version 1 and infer metadata: cannot distinguish origin or validate the two card kinds.
- Inject the dataset while migrating version 1: surprises existing learners and changes active-session
  scope without consent.

## Resolution Status

All Technical Context choices are resolved. No `NEEDS CLARIFICATION` items remain.
