> Run with: Opus 5.5 / high
> Machine: dell

# Robots Kopp, Tilk and Piilu: capabilities, job queue, animated builds from blueprints

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# Robots Kopp, Tilk and Piilu: capabilities, job queue, animated builds from blueprints

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `01-product.md` › The robots and `04-ai-agents.md` › Robot brain and › Capabilities). This slice:

> Give each agent a set of explicit capabilities, for example: move, build, collect, plant, harvest, explore, talk, create, transport, help. The game engine must validate and execute all actions. … AI agents should cooperate when appropriate and be able to complete multi-step tasks. … The child should also be able to stop, undo or modify AI actions. … Animated construction.

No LLM in this task: everything follows fixed rules and works offline. Schedules, the farm, treasures and day and night come in 011.

## Analysis

- Depends on: 006, 007, 009.
- Affected files: `src/lib/sim/robots/{brain,capabilities,validate,buildJob}.ts` (+ tests), `src/lib/sim/blueprints/*.ts` (+ tests), `src/lib/render/robots.ts`.

## Implementation Plan

1. Blueprints with parameters (`05-data-models.md`): house, treehouse, tower, bridge, pool, slide tower, fence ring, animal pen, castle, path. Each has a `params` zod schema, `generate` and `anchors`. Test: every output stays in bounds.
2. Capabilities as functions that produce commands. Each robot's list (01). `validate(world, robot, job)` rejects unknown ids, out-of-range parameters, a missing capability and blocked footprints, with a reason.
3. Build job: walk to the site, place blocks row by row from the bottom up (about 20 a second) with sounds, and one grouped undo entry (`buildId`). Progress survives a reload. Cooperation: Piilu carries a block pile first, Tilk plants flowers around it afterwards.
4. Brain: the state machine and job queue from 04. Child jobs go first. ✋ (`stopRobots`) clears every queue and leaves partial builds in place (↶ removes them).
5. For now, a debug panel (`?debug`) assigns jobs. The child's command builder comes in 012.
6. Robot looks from primitives (01): Kopp yellow with a digger-bucket arm, Tilk green with a watering-can head, Piilu blue with a periscope eye. Idle bob, walk, work and wave animations. Their spoken lines come from 009.

## Acceptance criteria

- [ ] A house job is built row by row by Kopp, with Piilu bringing blocks and Tilk planting, and removed in one ↶ (e2e + GIF).
- [ ] A plan naming an unknown template, an over-size build or a capability the robot lacks is rejected, with no change to the world (test).
- [ ] ✋ stops all robots mid-build. Reloading mid-build resumes it (e2e).
- [ ] Every blueprint at its minimum and maximum parameters generates inside the world bounds (test).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (GIF of a build)

*GitHub issue #10 — end the commit subject with* `(#10)`*.*

_From Kanban card `d26113c4-cb46-4306-88b2-d66f5f6a0836`, moved to the agent list._

_GitHub issue #10 — end the commit subject with `(#10)`._

## Results

**Summary** — Kopp, Tilk and Piilu now live on the island and build together, all by fixed rules and offline.

- **Blueprints** (`src/lib/sim/blueprints/`): house, treehouse, tower, bridge, pool, slide tower, fence ring, animal pen,
  castle and path. Each has a zod `params` schema where every field has a default, and a `generate` that makes blocks and
  catalogue objects (a door, windows, a flag, a slide, a coop and a hay bale). `expand(id, params, at)` puts a build in
  the world, bottom row first, and gives its box. `anchors(box)` gives the attachment points for 015.
- **Capabilities** (`robots/capabilities.ts`): each robot's list from `01-product.md`, plus a zod args schema for
  move, explore, talk, build, transport and plant. `validate()` refuses an unknown robot, capability or template,
  parameters out of range, a capability the robot lacks, a capability not built yet (`notYet`: collect, harvest, help,
  create), a build off the map and a spot that is taken. Each refusal has a reason and changes nothing.
- **Job queue and brain** (`robots/orders.ts`, `brain.ts`, `buildJob.ts`, `jobs.ts`, `walk.ts`): new commands
  `assignTask` and `stopRobots`. Child jobs go ahead of other jobs. A build is split by skill: Piilu carries a pile of
  blocks to the site, Kopp walks over, waits for it, then places one piece a tick (20 a second) row by row, the objects
  last. Tilk then plants flowers in a ring around it. Each job waits on the one before it (`after`). Every piece shares the build's undo
  group, which moves to the top of the undo stack as it grows, so one ↶ removes house and flowers and cancels the
  build's remaining jobs. ✋ empties every queue and leaves the half build in place. `Job.step` is saved with the
  robots (`WorldSave.robots`, which defaults to robots at home for older saves), so a build resumes after a reload.
- **Robots in 3D** (`src/lib/render/robots.ts`): made from primitives. Kopp is yellow with a digger-bucket arm, Tilk
  green with a watering-can head, Piilu blue with a periscope eye. They bob when idle, rock while walking, work with
  their arm, can or eye, and wave when they speak. Piilu carries a pile of blocks on its head, and the pile at the site
  shrinks as Kopp builds. Robots speak lines from the 009 bank (`kopp.askPiilu`, `piilu.carrying`, `kopp.halfway`,
  `tilk.planting`…), so no new recordings were needed. A plop sounds at each new row.
- **HUD ✋** (`ui.stop`, already recorded) next to ↶. **`?debug` panel** (`ui/DebugPanel.svelte`): one button per
  blueprint. Kopp builds it at the nearest free spot in front of the camera (`findSite`, reusable in 012).
- **Bug found and fixed on the way:** the new tick → robots → commands imports closed an import cycle back into `tick.ts`.
  In the production bundle `catalog/actions.ts` then read `TICKS_PER_DAY` before it existed, and napping in the bed
  set the clock to NaN. `TICKS_PER_DAY` now lives in `world.ts`, and `tests/sim-purity.test.ts` fails on any import cycle
  in `src/lib/sim/` (checked: it catches this one).

**Files changed**
- Created: `src/lib/sim/blueprints/{types,houses,towers,ground,index}.ts` + `blueprints.test.ts`,
  `src/lib/sim/robots/{capabilities,validate,orders,brain,buildJob,jobs,walk,site}.ts` + `{validate,brain,site}.test.ts`,
  `src/lib/render/robots.ts`, `src/lib/ui/DebugPanel.svelte`, `tests/e2e/robots.e2e.ts`,
  `doc/screenshots/010-house-build.gif`, `doc/todo/019-undoBuildAfterReload.md` (Backlog follow-up).
- Modified: `src/lib/shared/save.ts` (Job, RobotSave, `robots`), `src/lib/sim/{world,rules,commands,tick,serialize,island,testing}.ts`,
  `src/lib/sim/catalog/actions.ts`, `src/lib/sim/serialize.test.ts`, `src/lib/render/scene.ts`, `src/lib/ui/Hud.svelte`,
  `src/routes/+page.svelte`, `tests/e2e/robi.d.ts`, `tests/sim-purity.test.ts`, `doc/plan/05-data-models.md`,
  `package.json` (0.9.0).

**Verification**
- [x] `npm run check`: 0 errors (the one warning is older, in `vanem/+page.svelte`).
- [x] `npm test`: 27 files, 620 tests pass. `npm run test:coverage`: `src/lib/sim/` at 99.8 % lines (robots 99 %,
  blueprints 100 %). **Note:** on this machine's default Node 24, 43 tests fail before and after this change
  (`Uint8Array.prototype.toBase64` arrives in Node 25). I verified with Node 26.15.1.
- [x] Acceptance: a house is built row by row by Kopp, with Piilu bringing blocks first and Tilk planting afterwards, then removed in one ↶. Covered by the sim test
  `brain.test.ts` and the e2e test "Kopp builds a house…" (passed, 7.6 min on software WebGL). GIF: `doc/screenshots/010-house-build.gif`.
- [x] Acceptance: unknown template, over-size build (params out of range, or too tall for the sky) and a missing capability are
  refused with no change to the world (`validate.test.ts` compares `hashWorld` before and after, plus queues, events and undo).
- [x] Acceptance: ✋ stops all robots mid-build, and a reload mid-build resumes it. Covered by sim tests and the e2e test "✋ stops every robot
  mid-build, and a reload mid-build carries on" (passed).
- [x] Acceptance: every blueprint at its minimum and maximum parameters stays inside the world (`blueprints.test.ts`, 20 cases).
- [x] `npm run test:e2e`: both new robots tests pass, and so does every other test except 8. Those 8 fail with the **same timeouts
  on an untouched `main`** (17fd862, run here for comparison), so they are older and come from this machine, not from this
  change. The machine has 4 cores at load ≈ 6, and SwiftShader takes about 290 % CPU, so the FPS counter reads "0 fps". The 8: island "renders and
  the console stays clean", movement ×3 ("tap walks", "dragging", "fps"), building ×2 ("all 12 colours…", "500 blocks"),
  parent "3-second press on the gear" and voice "every category and object card". Persistence "server away" and objects
  "mänguväljak" each failed once and passed on a rerun. The e2e run also found the import-cycle bug above: objects "maja"
  got a NaN clock, and it passes now. They are worth a rerun on the faster "dell" machine.

**Deviations**
- `assignTask` carries a `task: { cap, args }` and not an AI `Plan`. Turning a plan into tasks belongs to 015.
- `Job.step` counts pieces done, instead of a 0..1 `progress`. It is exact, so the resume needs no rounding.
- Blueprints take no `rng`: a build must regenerate exactly the same after a reload. `anchors` is one function over a build's box
  instead of one per blueprint.
- `RobotState` is saved as `{ id, pos, queue }`. Activity, path and aim are worked out again after a load.
- Robots move along their path without physics, and the avatar walks through them.
- Known gap → `019-undoBuildAfterReload.md` (Backlog): the undo stack is not saved, so after a reload one ↶ only removes the part
  of a resumed build that was built after the reload.
