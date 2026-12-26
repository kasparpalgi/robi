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
