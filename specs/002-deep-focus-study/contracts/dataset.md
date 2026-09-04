# Contract: Bundled French Dataset

## Boundary

The dataset module is a static, build-time input. Application code receives an already validated
dataset object and performs no network requests, scraping, language detection, translation, or content
generation at runtime.

## Dataset Release

Each release contains:

- a unique `datasetVersion`;
- at least 60 bundled cards;
- at least 10 cards at each CEFR level A1, A2, B1, B2, C1, and C2;
- both `word-explanation` and `phrase-correction` cards;
- a provenance manifest resolving every card source reference;
- a dataset-level CC BY-SA 4.0 notice and modification statement.

## Source Policy

- French terms and definition material come from a pinned French Wiktionary snapshot extracted through
  Wiktextract/Kaikki.
- Each used source records title, attribution party, source URL, canonical license URL, snapshot date,
  and whether its material was modified.
- Imported quotations and usage examples are excluded unless their individual redistribution terms
  are verified and recorded.
- FLELex is not incorporated because its CC BY-NC-SA license adds a NonCommercial restriction.
- The Sources & Licenses view renders the manifest locally and links to source and license pages.

## Editorial Policy

- CEFR levels are editorial classifications and are not copied from FLELex or inferred at runtime.
- Every correction card is intentionally authored as an exercise, includes a distinct corrected
  phrase and French explanation, and has a completed review marker.
- Every bundled card has at least one supporting source reference.
- Source text adaptations are marked in the manifest.

## Validation Result

Dataset validation returns either:

- `valid(dataset)`: all release, balance, card-shape, review, and provenance rules pass; or
- `invalid(issues)`: one or more paths violate the contract, and the production build/test gate fails.

Validation MUST reject duplicate card/source IDs, invalid CEFR values, fewer than 60 cards, fewer than
10 cards at any level, a missing card kind, unresolved source references, empty content, equal incorrect
and corrected phrases, incomplete correction review, non-HTTPS attribution links, or missing license
and modification notices.

## Attribution References

- French Wiktionary copyright terms: `https://en.wiktionary.org/wiki/Wiktionary:Copyrights`
- CC BY-SA 4.0: `https://creativecommons.org/licenses/by-sa/4.0/`
- Kaikki French dictionary: `https://kaikki.org/dictionary/French/index.html`
- Wiktextract extraction documentation: `https://github.com/tatuylonen/wiktextract`

## Contract Tests

- A conforming 60-card fixture with 10 cards per CEFR level passes.
- Each individual invariant above fails with a path-specific diagnostic.
- Dataset validation is deterministic and performs no network access.
- Attribution output includes credit, source and license links, snapshot date, and modification status.
