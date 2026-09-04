<!--
Sync Impact Report
- Version change: scaffold (unversioned) -> 1.0.0
- Modified principles: placeholder principles -> I. Readability Is a Feature;
	II. Architecture Makes Dependencies Explicit; III. Behavior Is Proven by Tests;
	IV. Simplicity Before Abstraction; V. User Experience and Data Integrity
- Added sections: Engineering Constraints; Development Workflow and Quality Gates
- Removed sections: none
- Follow-up TODOs: none
-->
# FluxFlash Constitution

## Core Principles

### I. Readability Is a Feature
Code MUST communicate intent through precise names, cohesive functions, and straightforward control
flow. Each module and component MUST have one clear responsibility. Dead code, unexplained magic
values, duplicated domain rules, and comments that merely restate code MUST be removed. Comments are
reserved for constraints and decisions that the code cannot make self-evident. Readability lowers the
cost and risk of every later change.

### II. Architecture Makes Dependencies Explicit
Presentation, application behavior, domain rules, and persistence concerns MUST remain identifiable
and MUST depend inward toward stable domain concepts. UI components MUST NOT own reusable scheduling,
session, or persistence rules. External APIs and browser storage MUST be accessed through narrow,
typed boundaries. Circular dependencies and hidden global state are prohibited. Every new abstraction
MUST state the responsibility it owns and the dependency it replaces or isolates.

### III. Behavior Is Proven by Tests (NON-NEGOTIABLE)
Every behavior change MUST include an automated test that fails without the change and passes with it.
Pure domain logic MUST have focused unit tests; component interactions MUST have integration tests;
critical study flows and persistence boundaries MUST have end-to-end or equivalent boundary coverage.
Tests MUST assert observable behavior rather than implementation details and MUST be deterministic.
Bug fixes MUST include a regression test. Untested changes require an explicit, time-bounded exception
recorded in the change review.

### IV. Simplicity Before Abstraction
Implementations MUST use the simplest design that satisfies current verified requirements. New
dependencies, layers, configuration, and generic frameworks MUST be justified by concrete complexity
they remove. Similar code MAY remain separate until its shared concept and change pattern are proven.
Refactoring MUST preserve behavior under tests. This rule prevents speculative flexibility from
obscuring the product's small, important domain.

### V. User Experience and Data Integrity
Study interactions MUST remain responsive, keyboard accessible, mobile usable, and understandable
without relying on animation alone. Reduced-motion preferences and failure states MUST be handled.
Card state, ratings, undo operations, and persisted session data MUST change atomically from the
user's perspective and MUST survive supported reload scenarios. Errors MUST be surfaced with enough
context to recover without exposing sensitive data. Visual polish never overrides accessibility,
correctness, or preservation of user-created content.

## Engineering Constraints

- TypeScript MUST run with strict type checking; `any` and unsafe assertions require documented
	justification at the use site.
- Next.js App Router and React conventions MUST be followed. Client components MUST be limited to
	boundaries that require browser APIs, local state, or direct interaction.
- Domain values and persisted records MUST have explicit types and validation at trust boundaries.
- Accessibility MUST meet WCAG 2.2 AA for supported user journeys, including keyboard operation,
	focus visibility, semantics, contrast, and reduced motion.
- Secrets and sensitive values MUST NOT be committed, logged, or exposed to client bundles.
- Repository-provided formatters, linters, type checks, and test runners are authoritative.

## Development Workflow and Quality Gates

1. A change MUST begin with an observable requirement and acceptance criteria.
2. Tests MUST be added or updated before the implementation is considered complete.
3. The smallest relevant tests MUST pass during development; the full lint, type-check, test, and
	 production-build gates MUST pass before merge.
4. Reviewers MUST verify dependency direction, naming, cohesive responsibilities, error handling,
	 accessibility impact, and adequate behavior coverage.
5. Architecture-affecting decisions MUST be captured in the feature plan or an architecture decision
	 record, including rejected alternatives and migration impact.
6. A change that violates a principle MUST document the violation, rationale, owner, expiry date, and
	 remediation plan. Silent exceptions are prohibited.

## Governance

This constitution supersedes conflicting development guidance. Amendments MUST be proposed as a
reviewable change to this document, explain their motivation and migration impact, and receive explicit
maintainer approval before dependent work is merged.

Constitution versions follow semantic versioning: MAJOR for incompatible principle removals or
redefinitions, MINOR for new principles or materially expanded obligations, and PATCH for
non-semantic clarifications. The Sync Impact Report MUST accompany every amendment.

Every feature plan and code review MUST include a constitution compliance check. Reviewers MUST block
unexplained violations. Maintainers MUST review this constitution at least annually and after material
architecture changes; the review MUST either amend the document or record that it remains applicable.

**Version**: 1.0.0 | **Ratified**: 2026-09-02 | **Last Amended**: 2026-09-02
