> Run with: Opus 5.6 / high
> Machine: karel

# 🗼 A tap on the ground does nothing when the child stands on its own tower

## Original Requirement

[NEVER REMOVE]

> 

# 🗼 A tap on the ground does nothing when the child stands on its own tower

Note: see also 058 as maybe point to do 2 in this session but maybe do only this one if context goes too high.

Found while verifying #54. It was there before: `main` at `22636ab` does the same.

## What happens

A block put where the avatar stands lifts it up, so a child who taps near its feet soon stands on a tower. From there `findPath` goes down one block at a time at most. So when the ground is further down, `walkTo` has nowhere to go: a tap on the ground does nothing, and what is more than 8 blocks away can't be built on either. The arrow keys still walk off the edge.

`tests/e2e/building.e2e.ts` › "a child builds with all 12 colours …" gets into this now and then, and fails with 30 taps without a block (3 of 37 runs on the MateBook in #54). Replayed without a browser with random tap timing, it got stuck in 46 of 180 runs, the same ones on `main` and in #54.

## To do

1. Let a tap walk off the edge when there is no other way. `findPath` has `falls` for this since #54 (used in `sim/voyage/ways.ts`). Falling hurts nobody.
2. Mind the robots and the cars: they use `findPath` too, and should stay as they are.

## Acceptance criteria

- [ ] From a tower of 6 blocks, a tap on the ground walks there.
- [ ] 24 of 24 repeats of "a child builds with all 12 colours" pass.

*GitHub issue #56 — end the commit subject with* `(#56)`*.*

_From Kanban card `a6ffa6d7-dbb8-4de3-8ca6-cd700dbc87a3`, moved to the agent list._

_GitHub issue #56 — end the commit subject with `(#56)`._

## Results

**Summary** — With no other way, a child's tap now walks off the edge (0.44.2).

- `sim/down.ts` (`wayDown`): first a way on foot, as before. If that does not get there, one over the edges (`falls`), but only to where there is more room to walk than up here. Without that rule a tap on a two-deep hole would drop the child into it, and from there no tap leads out.
- Who falls (`sim/tick.ts`) goes straight down first and then walks on. Otherwise it drifted over other piles into gaps that its way did not go through. And being stopped in the air no longer ends the way.
- It is for a child on foot only. Robots, cars, boats, races, football and tag find their way as before.

**Files changed**

- New: `src/lib/sim/down.ts`, `src/lib/sim/down.test.ts`
- Changed: `src/lib/sim/path.ts` (`search` also says whether it got there and how much room there is), `src/lib/sim/drive/seats.ts` (`wayTo`), `src/lib/sim/tick.ts`, `tests/e2e/building.e2e.ts`, `CLAUDE.md`, `doc/plan/03-architecture.md`, version

**Verification** (on `mac`, with the graphics card)

- `npm run check`: 0 errors. `npm test`: all 1474 pass. The new unit tests fail without the fix, and the one about the hole fails without its rule.
- 5,000 random heaps of piles: the child got to the ground it tapped in all but 16. In those the piles shut it in on all sides, or the place it could fall to had no more room than its own.
- The whole browser suite: 109 of 110 pass. The one that failed is "the child washes the animals and the Jam King" at line 57, which is #58 and was there before.
- A tap on what can't be reached at all takes up to twice as long to work out: 30–80 ms on karel.

**Acceptance criteria**

- [x] From a tower of 6 blocks, a tap on the ground walks there: `down.test.ts` (near, diagonal and far), and with a real tap "a tap on the ground gets the child down from a tower of 6 blocks" in `building.e2e.ts`.
- [x] 24 of 24 repeats of "a child builds with all 12 colours" pass: 24 of 24, and then 72 of 72 more, as it failed only about 1 time in 12 before.

**Deviations** — None. #58 is not in this commit.
