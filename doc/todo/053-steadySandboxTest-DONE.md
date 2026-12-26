> Run with: Opus 5.6 / medium
> Machine: dell

# The playground test taps the sandbox and misses, now and then

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / medium

# The playground test taps the sandbox and misses, now and then

Follow-up of #46, found while checking it.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": nothing in the game is broken by this, but a test that fails by chance hides a real fault some day.

## What happens

`tests/e2e/objects.e2e.ts` › "mänguväljak: every object is placed …" fails in about 1 of 8 runs (`E2E_GPU=1`, Karel, Node 26): 1 of 12 with #46, 2 of 12 on the commit before it. Always the same: object `o29`, the sandbox at `[31, 3, 31]`, the avatar at `[33.5, 3, 30.5]`, "tapping o29" is never seen. All six taps go somewhere else.

## To do

1. Repeat it (`--repeat-each=12`), and look at a screenshot of the moment: what is over the sandbox? (`pickObject` at the point that `screenOf` gives.)
2. If it is only the test: choose the point as a child would, where the object can be seen. If a child could not tap it either, mend the picking (`render/picking.ts`).

## Acceptance criteria

- [ ] 24 of 24 repeats pass.

*GitHub issue #53 — end the commit subject with* `(#53)`*.*

_From Kanban card `717027f2-fb73-4394-9141-ec251d4cfe9e`, moved to the agent list._

_GitHub issue #53 — end the commit subject with `(#53)`._

## Results

**Summary** — It was a fault in the game, not only in the test. A tap between the posts of the swing counted as the swing, though the sandbox was in plain sight behind it: picking used the whole box around an object, and a swing is mostly air.

- Where a tap goes through several boxes, it is now for the first thing that is really drawn there. This is so for objects, robots and animals.
- Where there is only one, its whole box still counts, so that small fingers hit it.
- The test taps where the object can be seen, as a child would, and not at six fixed spots.

**Files changed**

- Modified: `src/lib/render/picking.ts`, `src/lib/render/picking.test.ts`, `tests/e2e/objects.e2e.ts`, the version (0.43.1).

**Verification**

- [x] 24 of 24 repeats of "mänguväljak" pass (MateBook, graphics card). Before the change 5 of 24 failed.
- `npm run check`: no errors. `npm test`: all 1417 pass.
- Browser suite, in parts. On the MateBook 91 passed, 2 failed (the frame rate with 500 blocks, and 🎤 "Kopp, ehita torn") and 3 did not run. The MateBook went offline before the errors could be read, so why they failed there is not known.
- On Karel with the graphics card, the same code: all of `building` and `parent` pass, with those two among them (20 of 20, and the frame rate test 3 of 3 by itself). The tests with two computers: 12 of 12.
- On the Dell (software rendering) three tests of `building` and `parent` failed, two of them by a timeout. All three pass on Karel.

**Deviations** — None.
