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
