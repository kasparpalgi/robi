> Run with: Opus 5.6 / high
> Machine: karel

# ⚽ Jalgpall: a ball, two goals

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# ⚽ Jalgpall: a ball, two goals

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends play "Soccer".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. A game on the living island or "aside" (`sim/aside.ts`)? Decide first. "Aside" is easier, but a race runs only on its runner's page, and here both must kick the **same** ball: the shared turns (`lib/shared-island.ts`) already give that, so a flat field laid over the meadow in the shared world is probably simplest.
2. The ball is part of the simulation: position and speed, rolls, bounces from walls, and is kicked by running into it. No `Math` that may differ between browsers (`hypot()`).
3. Two goals. Robots take the free places, and the weaker side gets one more robot. First to 3 goals, and then both sides cheer. No clock.
4. A card on 🏆 with a picture, and the strip at the top shows the goals as ⚽⚽⚽.

## Acceptance criteria

- [ ] A child alone plays with the robots and can score by tapping only.
- [ ] Two pages see the ball in the same place (the same hash) through a whole game.
- [ ] After it the island is as it was.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #48 — end the commit subject with* `(#48)`*.*

_From Kanban card `bfbef509-d3f1-4e44-a57f-acdceecc5857`, moved to the agent list._

_GitHub issue #48 — end the commit subject with `(#48)`._
