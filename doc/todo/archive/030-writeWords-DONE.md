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

## Results

**Summary** — The child writes, and what is written gets built. It starts only when the child knows the letters.

- **When it begins.** "Make typing once all letters known": when each of the 23 letters has been right twice. A slip later does not close it again. `/vanem` › Kirjutamine
  says how many letters are there so far.
- **The keyboard is on the screen, in the order A, B, D, E …** "Not qwerty external keys" in the beginning: until then the real keyboard writes nothing (and moves
  nothing). It joins when every letter has been right four times. The screen keyboard stays.
- **Kopp asks.** Every other question is now a word with its picture. The first time one letter is missing (_ U U), the one the child knows least, among six. Once that
  was right, the whole word is asked on later days. The words are 2–6 letters long, from what Kopp builds and the catalogue, the shortest first.
- **A wrong letter only wobbles.** After two, the right one glows and sounds.
- **⌨️ beside 💡**: the child's own word. TORN, and TRON too, becomes "Kopp ehitab torni." with ✔ as always. A catalogue word (KIVI, AUTO) lands beside the child.
  A word nobody knows stays there to be changed. ✖ and Esc close it.
- **What is learnt.** Each letter counts as an answer: right, or wrong when it had to glow. An asked word has its own record in `data/learning.json`.

**What a person needs to do** (nothing blocks)
1. With a new `data/learning.json` it takes a few weeks of playing before ⌨️ appears. To try it now: open `/?test&reading` and run this in the browser console:
   `robi.view.learning = Object.fromEntries([...'ABDEGHIJKLMNOPRSTUVÕÄÖÜ'].map(l => [l, {box: 2, due: '9999-01-01', seen: 4, right: 4}]))`
2. Listen to the four new recordings: `static/voice/kopp.{missingLetter,writeWord,unknownWord}.ogg`, `ui.write.ogg`. The letter sounds still need an ear too (029).

**Files changed**
- Created: `src/lib/shared/writing.ts` and `src/lib/input/writeTool.ts` (each with a test), `src/lib/ui/WritingCard.svelte`, `tests/e2e/writing.e2e.ts`, four recordings,
  `doc/screenshots/030-{tron,missing,whole}.jpg`
- Modified: `shared/learning.ts`, `learning-client.ts`, `input/{keys,letterTool}.ts`, `play.ts`, `game.svelte.ts`, `sim/robots/hear.ts` (two swapped letters are one mistake,
  so TRON is TORN; TEE alone is a road), `ui/RobotBar.svelte`, `routes/{+page.svelte,api/learning/+server.ts,vanem/ReadingPanel.svelte}`,
  `i18n/{et.ts,lines/kopp.ts}`, tests, `doc/plan/{05,09}`, `CLAUDE.md`, version 0.24.0

**Verification** (tests run on `mac`; `mate` did not answer)
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 63 files, 997 tests. Lines covered in `sim/`: over 99 %.
- [ ] `npm run test:e2e` (`E2E_GPU=1`): 69 of 71 passed, all the new ones included. The two that failed are the two that 029 found failing on older code. I did not run
  them on the old code again:
  - `wish.e2e.ts` "a treehouse with a pool…": the same "Äge mõte!" mismatch as in 029.
  - `building.e2e.ts` "a child builds with all 12 colours…" fails now and then: 2 of 5 runs here, 3 of 10 in 029.

**Acceptance criteria**
- [x] Typing TORN or TRON and then ✔ builds a tower: `writing.e2e.ts` "TORN / TRON on the screen keyboard, ✔, and Kopp builds a tower".
- [x] The arrow keys and WASD don't move anything while the child writes, and do again after ✖: `writing.e2e.ts` "the keys write and nobody walks, until ✖".
- [x] Every word it asks for is made of letters the child has met: `writing.test.ts` "is made of letters the child has met, all the way…" (200 days of play).
- [x] It works by tapping only, without a keyboard: `writing.e2e.ts` "Kopp asks for a missing letter and then for the whole word, by tapping only" (a phone with touch).

**Deviations**
- The missing letter also waits until all letters are known, as the last line of the plan says. If a word should come as soon as *its own* letters are known, change
  `canWrite` in `shared/writing.ts`.
- "In the beginning" had no end in the request. I chose four right answers for each letter (`canType`).
- Added: catalogue words land as objects, because Kopp asks for them and the child would then try them with ⌨️.
- An unknown word never goes to the AI, also when it is on.
