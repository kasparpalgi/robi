> Run with: Sonnet 5.6 / medium
> Machine: karel

# Three e2e tests that fail now and then: the first five minutes, the treehouse wish and the 48 blocks

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / medium

# Three e2e tests that fail now and then: the first five minutes, the treehouse wish and the 48 blocks

## Original Requirement

\[NEVER REMOVE\]

Found while running #35. All three also fail on the commit before it (`ef08725`), so it is not something that #35 broke.

## Analysis

- `intro.e2e.ts` **› "a fresh world plays the first five minutes"** can stay at the step `piilu`, until its 40 minutes are over. `follow()` taps the hand every 1.5 s, also while the avatar is still walking. The avatar then goes up on Kopp's new house (`[31, 5, 29]`) and down again, left and right in turn, and Piilu waits at `[34, 3, 37]`. In one run the build tool was also open at the end, so the tap on the chest did not open it. On a Mac with 3 workers it was 1 of 11 runs on `ef08725`, and 4 of 13 with #35. The avatar's places are the same in both, so it is probably chance, but that is too few runs to be sure.
- **A child who taps fast can do the same.** So look first at the game: could a tap on a far object find a way around the house, and does the tap on the chest work with the build tool open?
- `wish.e2e.ts` **› "a treehouse with a pool and three slides"** looks for the bubble "Äge mõte!", but the next line may be on show already. On both commits it failed 4 of 4 times when run with `--repeat-each=4`. The file already collects the lines that were shown (`lines.shown`): use that.
- `building.e2e.ts` **› "a child builds with all 12 colours and 4 materials"** failed 5 of 10 times on `ef08725` and 2 of 10 with #35 (`--repeat-each=10`): the eraser's tap hits nothing (48 blocks, not 47), or 30 taps in a row place no block.

## Acceptance criteria

- [ ] `E2E_GPU=1 npx playwright test intro wish building --repeat-each=10` passes.
- [ ] Tapping the hand every 1.5 s brings the child to the chest from any side of the house (unit test on the path, or the e2e).

*GitHub issue #39 — end the commit subject with* `(#39)`*.*

_From Kanban card `3fdf2ff5-8efa-4339-8794-dfcf93247c20`, moved to the agent list._

_GitHub issue #39 — end the commit subject with `(#39)`._

## Results

**Summary**

- **Intro (a game bug, a child could hit it too):** the pointing hand aimed straight at the chest, through Kopp's new
  house, so a tap on it walked onto the roof and back. Now the hand is on an object only when a tap there reaches it;
  otherwise it points along the path round what is in the way (or to the screen's edge when that is behind the camera).
  In the `piilu` step the camera also turns to the chest.
- **Chest with 🧱 in hand:** a shut chest now opens whatever tool is chosen (before, the tap placed a block or walked).
- **Treehouse wish (test):** waits up to 30 s for the line among all that were shown; it queues behind earlier lines.
- **48 blocks (test):** the eraser tries spots until it hits a block, and ↶ is pressed as often as there are steps.

**Files changed** — modified: `src/lib/render/marks.ts`, `src/lib/sim/onboarding.ts`, `src/lib/input/taps.ts`,
`tests/e2e/wish.e2e.ts`, `tests/e2e/building.e2e.ts`, `package.json` (0.32.0), `package-lock.json`. Created:
`src/lib/render/marks.test.ts`, `src/lib/input/taps.test.ts`, `doc/todo/041-removePlayerE2eFlaky.md`.

**Verification** (on the Mac, Node 26)

- `npm run check`: 0 errors. Prettier: clean.
- `npm run test:coverage`: 1153 passed, `sim/` 99.6 % lines.
- `E2E_GPU=1 npx playwright test intro wish building --repeat-each=10`: 90 passed.
- Full e2e: 75 passed, 1 failed, 6 after it did not run (`parent.e2e.ts`, removing a child). The `parent` file alone:
  14 passed, with and without these changes. Filed as 041.

**Acceptance criteria**

- [x] `E2E_GPU=1 npx playwright test intro wish building --repeat-each=10` passes: 90 passed (11.0 min).
- [x] Tapping the hand every 1.5 s brings the child to the chest from any side of the house: `marks.test.ts`, four
  sides, five starts each, with the real camera and picking. All four sides failed with the old `marks.ts`.

**Deviations**

- The test house is the `house` blueprint on flat ground, not the whole island.
- The other failure in the ticket, 30 taps placing no block, did not happen in either repeated run (20 runs of that
  test), and nothing was changed for it.
