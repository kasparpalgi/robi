> Run with: Sonnet 5.5 / medium
> Machine: dell

# ↶ removes a whole robot build even after a reload

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.5 / medium

# ↶ removes a whole robot build even after a reload

## Original Requirement

Follow-up of #10 (`doc/todo/010-robotsAndBuilds-DONE.md`). From the plan (`doc/plan/04-ai-agents.md` › The planning flow, step 6):

> The build is ordinary blocks and objects tagged with a `buildId`. ↶ removes it in one step.

## Analysis

The undo stack is not saved (`05-data-models.md` › Commands). A robot build that was half done when the page reloaded goes on after the reload, but only the part built *after* the reload is in the new undo entry: one ↶ leaves the first half standing. Objects carry `buildId`, blocks do not.

- Affected files: `src/lib/sim/serialize.ts`, `src/lib/shared/save.ts`, `src/lib/sim/commands.ts`.

## Implementation Plan

1. Save the undo entries of builds that are still going on (their `group` and changes), or keep a small `builds: { id, cells }[]` record in the save, at most a few, dropped when the build is undone or a day old.
2. On load, put those entries back on the undo stack, so ↶ after a reload removes the whole build.
3. Test: build half a house, save, load, finish it, one ↶ → no blocks and no flowers left.

NOTE: Also brand the game "ROBI MÄNGUD" everywhere in the app.

## Acceptance criteria

- [ ] One ↶ removes a build that was resumed after a reload, flowers included (sim test).
- [ ] An older save still loads.

## Verification

- [ ] `npm run check`
- [ ] `npm test`

*GitHub issue #19 — end the commit subject with* `(#19)`*.*

_From Kanban card `aa1628eb-8677-4880-aeae-b833899b9f1c`, moved to the agent list._

_GitHub issue #19 — end the commit subject with `(#19)`._

## Results

**Summary** — The save now holds a `builds` list: the undo entries (group + exact before-values) of robot builds whose jobs are still in a robot queue. `load` puts them back on the undo stack, so one ↶ after a reload removes the whole build, flowers included. Entries of finished or undone builds are not saved. Older saves load with `builds: []`. The game is branded "ROBI MÄNGUD" (page title; CLAUDE.md intro) — no other visible occurrence of the old name existed.
**Files changed** — modified `src/lib/shared/save.ts`, `src/lib/sim/serialize.ts`, `src/lib/sim/serialize.test.ts`, `src/lib/sim/robots/brain.test.ts`, `src/routes/+page.svelte`, `CLAUDE.md`.
**Verification** — `npm run check` 0 errors; `npm test` 699/699 pass (on Node 26; the default Node 24 lacks `Uint8Array.toBase64`, which fails the existing suite regardless of this change). New test: build half a house, save, load, finish, one ↶ → no blocks, no objects.
**Deviations** — "a day old" expiry skipped: only builds with a live job are saved, which bounds the list without a clock.
