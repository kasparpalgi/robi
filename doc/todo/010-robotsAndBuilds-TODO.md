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
