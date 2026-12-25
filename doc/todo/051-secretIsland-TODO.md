> Run with: Opus 5.6 / xhigh
> Machine: dell

# 🗺️ A boat trip to a second island with secret places

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / xhigh

# 🗺️ A boat trip to a second island with secret places

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* one can "explore different worlds and discover secret places".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. Decide how a second island lives in the save: a world is 64 × 64 blocks from a seed (`sim/island.ts`), and the shared island gives **one** world to everybody. Smallest first step: everybody goes together by boat, the page swaps the world, and home waits as it is in a race.
2. One other island, not five: snow or candy, with its own blocks and colours. Secret places in it: behind a waterfall, in a hollow tree, under a bridge.
3. What is found there comes home: a new object in 🎠, stars for the hats, and a new friend (`FriendKind`).
4. Bigger than one session if the island is also to be built on. Then file the rest.

## Acceptance criteria

- [ ] There and back, and home is exactly as it was (the same hash).
- [ ] The second island needs no reading, and has nothing to lose.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #51 — end the commit subject with* `(#51)`*.*

_From Kanban card `7720732e-6e47-4b1c-9981-38480464203a`, moved to the agent list._

_GitHub issue #51 — end the commit subject with `(#51)`._
