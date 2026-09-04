# UI Contract: Deep Focus Study

## Purpose

Defines learner-visible states, commands, and outcomes. All commands have equivalent semantic button
and keyboard paths; gestures and haptics are enhancements.

## Route Contracts

### Collection Route `/`

| State | Required presentation | Available commands |
| --- | --- | --- |
| First use | Pristine bundled collection with mixed CEFR levels | Start study, open Quick Add, view sources |
| Ready with cards | Personal card count and study entry | Start study, open Quick Add, view sources |
| Ready without cards | Empty collection message | Open Quick Add |
| Quick Add open | Fields labeled Mot français and Explication en français with validation region | Save, cancel |
| Recovery required | Prior cards/history could not be restored | Restore pristine dataset, keep recovery state |
| Persistence unavailable | Changes cannot be retained after departure | Continue in memory |

### Sources Route `/sources`

Displays the bundled dataset version, source title and creator, source and license links, snapshot date,
attribution text, and whether material was modified. It contains no runtime-fetched content and is
reachable from the collection route.

### Study Route `/study`

| State | Required presentation | Available commands |
| --- | --- | --- |
| Loading | Non-motion-dependent progress indication | None |
| Empty | No cards to study | Add cards, return to collection |
| Active/word front | French term, card-kind label, CEFR level when present, up to two secondary cards, progress, remaining count | Reveal explanation, Hard, Good, Easy, leave |
| Active/word back | French explanation with the same informational labels and controls | Show term, Hard, Good, Easy, leave |
| Active/correction front | Intentionally incorrect phrase, correction-card label, CEFR level | Reveal correction, Hard, Good, Easy, leave |
| Active/correction back | Corrected phrase followed by its French error explanation | Show incorrect phrase, Hard, Good, Easy, leave |
| Active/undo available | Active state plus remaining undo opportunity | Undo latest rating |
| Commit in progress | Current action acknowledged; duplicate rating controls disabled | None until commit resolves |
| Complete | Hard, Good, Easy, and mastered totals | Return to collection, begin another eligible session |
| Recovery required | Prior active session could not be restored | Start fresh, return to collection |

## Input Mapping

| Command | Pointer/touch | Keyboard | Gesture |
| --- | --- | --- | --- |
| Reveal or conceal | Activate current card | `Space` | None |
| Hard | Activate Hard control | `1` | Swipe left past threshold |
| Good | Activate Good control | `2` | Swipe right past threshold |
| Easy | Activate Easy control | `3` | Swipe up past threshold |
| Undo | Activate Undo control | `Ctrl+Z` or `Cmd+Z` | None |
| Leave study | Activate Back control | Normal focus and activation | None |

Keyboard shortcuts do not fire while focus is inside an editable field. A key repeat, overlapping
pointer event, or gesture completion with the same active transition can commit at most one rating.

## Gesture Contract

- A gesture commits only after crossing the visible directional threshold and releasing.
- A gesture below threshold returns the card to its resting position and changes no domain state.
- During commit, all rating paths are locked to the same transition identifier.
- Hard uses leftward feedback, Good rightward feedback, and Easy upward feedback, but direction and
  color are never the only indication; the rating label remains visible.

## Progress Contract

- `remaining` is the current queue length.
- The visual progress indicator uses cards removed from the initial queue, not total rating events, so
  repeated Hard ratings cannot move progress backward or beyond 100%.
- Rating totals count every non-reversed event, including repeated Hard events.
- Reveal and conceal do not change progress, remaining count, or totals.

## Undo Contract

- Undo becomes available immediately after a successful rating and remains available until five
  seconds after that commit.
- Starting another rating closes the previous opportunity before committing the next event.
- Successful undo restores the rated card as current, its pre-rating mastery, queue, progress, and all
  totals, then removes the opportunity.
- Reload preserves the committed result and closes the transient undo opportunity.
- Expired or repeated undo requests have no effect.

## Formatting Contract

Card text supports bold, italic, inline code, and fenced code blocks. Source text is shown as text when
syntax is incomplete. Raw HTML, scripts, frames, links, images, and automatic external loads are not
rendered as active content.

French words and explanations preserve Unicode letters, ligatures, apostrophes, and diacritics. The UI
does not claim that entered text was translated or language-verified; authors remain responsible for
writing the explanation in French.

Long content scrolls within the card reading area. At a 320-pixel viewport, the current card and all
primary controls remain reachable without horizontal page scrolling.

## Card Metadata Contract

- Bundled cards display exactly one A1-C2 CEFR label on both sides.
- Learner-created cards display no invented level and remain word-explanation cards.
- CEFR is informational: it does not filter, sort, schedule, rate, or style cards by difficulty.
- Card kind is conveyed with text, not color alone.
- Secondary stack previews are not exposed as duplicate interactive controls.

## Accessibility Contract

- Interactive elements expose semantic names and visible focus indicators.
- Status changes such as rating committed, undo completed, recovery failure, and session complete are
  announced without requiring focus movement.
- Hard, Good, and Easy use text and icon/direction cues in addition to color.
- Reduced motion replaces deal, flip, swipe, sparkle, and pulse movement with immediate state changes
  or short opacity transitions.
- Vibration failure is ignored and never changes the command outcome.
- Focus moves predictably: Quick Add opens on Mot français; validation returns focus to the first
  invalid field; session completion moves focus to the summary heading.

## Error Contract

| Condition | Learner-visible behavior | Data behavior |
| --- | --- | --- |
| Invalid card content | Identify Front, Back, or collection limit | Do not create card |
| Unreadable retained data | Explain that prior data could not be restored; offer pristine dataset restoration | Preserve unreadable raw value until confirmed |
| Retention unavailable | Explain that current changes are temporary | Continue with in-memory document |
| Duplicate rating input | No additional visible error required | Ignore duplicate transition |
