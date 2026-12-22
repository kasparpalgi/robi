> Run with: Sonnet 5.5 / medium
> Machine: dell

# Split the game page into small modules

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.5 / medium

# Split the game page into small modules

## Original Requirement

Follow-up of #13. `src/routes/+page.svelte` holds the start of a session (time limit, world, intro, avatar picker), the frame loop, the tap handler, the test hooks (`window.robi`) and the end of a session. After task 013 it is about 275 lines; the project's rule is files of about 100 lines, 200 at most.

## Analysis

- Natural seams: the tap handler (`createPointer` options) → `src/lib/input/taps.ts`; the session (`getPlay`, `startClock`, `goodnight`, `photos`) → `src/lib/session.ts`; the test hooks → a small `testHooks.ts`.
- No behaviour changes. The e2e tests (`tests/e2e/*.e2e.ts`) cover the page; run the quick ones (`intro`, `parent`, `persistence`, `voice`).

## Acceptance criteria

- [ ] `+page.svelte` is under 150 lines, and every new file under 150.
- [ ] `npm run check`, `npm test` and the e2e tests named above pass.

*GitHub issue #21 — end the commit subject with* `(#21)`*.*

_From Kanban card `62acc735-98c6-4b52-9ddc-15899d25d228`, moved to the agent list._

_GitHub issue #21 — end the commit subject with `(#21)`._

## Results

The agent finished the run but never renamed the file, so the runner completed it. The tree was clean with nothing left to commit — see the `.log` beside this file for the full session.

## Results of the second run (2026-12-21)

**Summary** — The first run changed no code: the runner renamed the file to `-DONE.md` (a7a84e7) while `+page.svelte`
was still 306 lines. This run did the split, with no behaviour change:

- `src/routes/+page.svelte` (306 → 83 lines): the canvas and the UI only.
- `src/lib/session.ts` (96): the time limit, the world, the intro, the avatar picker, and the end of the session.
- `src/lib/play.ts` (109): the running game, with the frame loop, the tools and `goodnight`.
- `src/lib/input/taps.ts` (60): what a tap, a hover and a drag do.
- `src/lib/testHooks.ts` (33): `window.robi` on a `?test` page.

**Files changed** — created: the four modules above. Modified: `src/routes/+page.svelte`, `CLAUDE.md`,
`doc/plan/03-architecture.md`, `package.json` and `package-lock.json` (0.16.1).

**Verification** — `npm run check`: 0 errors, 0 warnings. `npm test`: 823 passed. `E2E_GPU=1 npm run test:e2e`: all 51
passed in 4.2 minutes, on the graphics card.

**Acceptance criteria**

- [x] `+page.svelte` is under 150 lines, and every new file under 150: 83, and at most 109 (`wc -l`).
- [x] `npm run check`, `npm test` and the e2e tests named above pass: see Verification. The whole e2e suite ran, not only
      `intro`, `parent`, `persistence` and `voice`.

**Deviations** — The running game became a module of its own, `play.ts`: with it inside, `session.ts` would have been about
200 lines. The run was on `tservo`, not on `dell` as the header says, because it was started by hand there.
