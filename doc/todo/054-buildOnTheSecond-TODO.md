> Run with: Opus 5.6 / xhigh
> Machine: karel

# 🏔️ Build on the second island, and something to do there that home does not have

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / xhigh

# 🏔️ Build on the second island, and something to do there that home does not have

Follow-up of #51.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* one can "explore different worlds and discover secret places".

From #51 "A boat trip to a second island with secret places": "Bigger than one session if the island is also to be built on. Then file the rest."

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

⛵ Saladuste saar (`sim/voyage/`) is laid over the shared island and is never saved: it is made from numbers each time (`isle.ts`), and only `world.album` keeps what was found. No blocks or objects can be placed there, and the robots do no work.

## To do

1. First ask: does the child want to build there, or only to visit? Watch a few trips. If only to visit, do 3 and leave out 2.
2. Building there: the second island has to be saved, beside home and never mixed with it (`shared/save.ts`, `sim/serialize.ts`, `sim/whole.ts`, `lib/save-client.ts`). ↶, the marks and the question "may I take this away?" are for one island at a time. The secret places have to stay reachable, whatever is built.
3. Something of its own: ice that one slides on, a sledge down the mountain, or snow to roll into a bigger snowman.

## Acceptance criteria

- [ ] What is built there is there on the next trip, and home is still exactly as it was (the same hash).
- [ ] An older save opens as before.
- [ ] Nobody can shut a secret place, or themselves, in.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #54 — end the commit subject with* `(#54)`*.*

_From Kanban card `2cb0cf6a-00e1-4fa4-aadd-6642e9aa7476`, moved to the agent list._

_GitHub issue #54 — end the commit subject with `(#54)`._
