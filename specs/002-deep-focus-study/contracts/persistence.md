# Contract: Retained Study Data

## Boundary

The persistence adapter is the only module permitted to read or write browser-retained study data.
Callers exchange typed domain documents and typed recovery outcomes; they never parse serialized data.

## Logical Operations

### `loadStudyDocument()`

Returns exactly one recovery outcome:

| Outcome | Meaning | Required caller behavior |
| --- | --- | --- |
| `ready(document)` | Version 2 and invariants are valid | Use the document without reseeding |
| `migrated(document)` | Valid version 1 was converted to version 2 | Persist and use it without injecting bundled cards |
| `empty` | No document exists | Initialize one pristine copy of the current bundled dataset |
| `unsupported-version(raw)` | Version is not recognized | Keep raw data; offer fresh start |
| `invalid(raw, issues)` | Parsing or validation failed | Keep raw data; explain recovery and offer fresh start |
| `unavailable(reason)` | Retention cannot be accessed | Continue in memory and disclose temporary mode |

The operation MUST NOT silently substitute sample cards for invalid or unavailable user data.

### `saveStudyDocument(document)`

Validates the complete document before serialization and returns:

- `saved`: the complete serialized document replaced the previous committed value.
- `invalid(issues)`: the supplied value failed schema or cross-entity invariants; nothing was written.
- `unavailable(reason)`: writing failed; the prior committed value remains authoritative.

A save is whole-document replacement. Partial queue, counter, event, or mastery writes are prohibited.

### `clearAndInitialize(dataset)`

Runs only after explicit learner confirmation from a recovery state. It replaces unreadable or
unsupported data with a valid version 2 document containing one pristine copy of `dataset`, no active
session, and empty history. It returns the same outcomes as save.

## Version 2 Serialized Shape

```json
{
  "schemaVersion": 2,
  "seededDatasetVersion": "2026.09.1",
  "cards": [],
  "activeSession": null,
  "sessionHistory": []
}
```

The illustrative empty `cards` array above is valid only for migrated or learner-modified documents;
first-use and fresh-start documents contain every bundled card.

Detailed fields and cross-entity rules are defined in [data-model.md](../data-model.md). Unknown object
properties are discarded only after a recognized version validates; unknown schema versions are never
coerced into version 2.

## Initialization and Migration

### First Use

1. Validate the static dataset and provenance manifest.
2. Clone every bundled card with its deterministic ID and pristine mastery state.
3. Set `seededDatasetVersion` to the current dataset version.
4. Save the complete document once before presenting the ready collection.

### Version 1 Migration

1. Validate the complete version 1 document under its original schema.
2. Convert each card to a learner-origin word-explanation card with null CEFR and no sources.
3. Preserve IDs, content, mastery, timestamps, active queue/event references, and history.
4. Set `seededDatasetVersion` to null; do not append bundled cards.
5. Validate and atomically save the version 2 result.

Ordinary version 2 loads never compare against the current bundled card list to append or restore
cards. A dataset release therefore cannot overwrite retained learner state.

## Commit Ordering

### Start Session

1. Build and validate the initial active session from the current card collection.
2. Save the complete document.
3. Present the active session only after the save succeeds, or disclose temporary mode if persistence
   is unavailable and the learner elects to continue.

### Rate Card

1. Allocate a unique transition identifier and lock rating inputs.
2. Apply one pure domain transition to queue, event list, counts, and card mastery.
3. Validate and save the complete resulting document.
4. Publish the new UI state and start the five-second undo deadline.
5. Unlock input. Repeated input carrying the same transition identifier is ignored.

If step 3 fails, retain the previous committed UI and document state and unlock input with a recoverable
message.

### Undo

1. Confirm the opportunity identifies the latest event and has not expired.
2. Apply the inverse transition from the snapshot.
3. Validate and save the complete resulting document.
4. Publish the restored state and clear the undo opportunity.

If saving fails, keep the rated state and leave undo available until its original deadline.

### Complete Session

The rating that empties the queue, completed session state, immutable summary, and removal of the active
session are saved in one document replacement. The summary is shown only from the committed result.

## Reload Semantics

- A valid active session resumes from its latest committed queue, card mastery, events, and counts.
- `currentSide` resumes as `front`.
- Transient transition locks, animation state, and undo opportunities are cleared.
- A completed summary remains history and is not reopened as an active session.

## Validation Invariants

In addition to field validation from the data model:

- Card IDs, session IDs, summary session IDs, and event IDs are unique in their scopes.
- Card kind fields match their discriminated content shape.
- Bundled cards have a valid CEFR level and resolvable source IDs; learner cards have null CEFR and no
  source IDs.
- Every active queue and event card ID exists in the retained collection.
- Counts equal non-reversed events.
- Completed sessions have empty queues and completion timestamps.
- Active sessions have non-empty queues and no completion timestamp.
- Resource protections MUST be based on payload bytes and operational limits rather than a fixed card
  count, so collection growth does not invalidate otherwise valid persisted data.

## Security and Privacy

- Card content is serialized as data and never interpreted by the adapter.
- Dataset provenance is static metadata and contains no learner data.
- Recovery diagnostics expose validation paths and categories, not card contents.
- No retained document or card content is logged in production.
- Data remains on the current device; this contract defines no network operation.

## Contract Tests

- Empty, valid, invalid JSON, unsupported version, duplicate IDs, missing references, and incorrect
  counters return their specified outcomes.
- Version 1 migration preserves all learner state, produces version 2, and adds no bundled cards.
- First use and confirmed fresh start create exactly one pristine dataset copy; 50 reloads add none.
- A failed save does not replace the last valid document.
- Rate, undo, and completion each produce one whole-document write.
- Reload clears transient state while preserving the latest committed domain state.
- A fresh start occurs only after explicit confirmation and restores the current pristine dataset.
