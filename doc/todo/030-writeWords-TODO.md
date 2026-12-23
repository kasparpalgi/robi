> Run with: Opus 5.6 / high
> Machine: karel

# Writing: the child types letters and words, and a written word gets built

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# Writing: the child types letters and words, and a written word gets built

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/09-reading.md` (step 3). This slice:

> and later maybe as progressing asking to type letter in. Later words.

## Analysis

- Depends on: 029 (what is learnt, and which letters the child has met).

## Implementation Plan

1. The missing letter: M \_ J A with a picture. The child presses the key, or taps one of six letter blocks on a touch screen. It grows and sounds.
2. The whole word from its picture, letter by letter. A wrong key only wobbles. After two wrong ones the right letter glows.
3. **A word that is written gets built.** ⌨️ beside 💡 (only with "Lugema õppimine" on): the child writes TORN, and it becomes the order "Kopp ehitab torni", through `hearOrder()` in `sim/robots/hear.ts`, which already forgives 1–2 wrong letters. ✔ as always.
4. While it is open, keys write and don't walk (`input/keys.ts`). ✖ and Esc close it.
5. Each letter typed counts as an answer in the record from 029.

Make typing once all letters known and typing from a, b, c, d keyboard in the beginning on screen not qwerty external keys.

## Acceptance criteria

- [ ] Typing TORN or TRON and then ✔ builds a tower (e2e).
- [ ] The arrow keys and WASD don't move anything while the child writes, and do again after ✖ (e2e).
- [ ] Every word it asks for is made of letters the child has met (unit test).
- [ ] It works by tapping only, without a keyboard (e2e with `touch`).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #30 — end the commit subject with* `(#30)`*.*

_From Kanban card `9ca5deba-77ab-4395-ab8c-3f7c72b70346`, moved to the agent list._

_GitHub issue #30 — end the commit subject with `(#30)`._
