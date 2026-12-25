> Run with: Opus 5.6 / medium
> Machine: karel

# 🫐 Kull: tag with jam

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / medium

# 🫐 Kull: tag with jam

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends play "Infection mode (tag): infected players chase the others".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. One is "it" and wears the coat of jam (`render/quest/jam.ts`). Who is touched gets it on, and chases too. The last clean one is the next "it".
2. The robots play as well, so that it works for one child. They run a little slower than the child, and get slower after two losses in a row (as `sim/challenge.ts`).
3. Reuse from 🫐 Moosiseiklus: `Player.jam`, the king's ring is not needed, the strip at the top shows who is still clean.
4. A round is over in about two minutes at most. Funny, not frightening: who is caught giggles.

## Acceptance criteria

- [ ] A child alone can play it against the three robots, tapping only.
- [ ] Two pages agree on who is caught (the same hash).

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #49 — end the commit subject with* `(#49)`*.*

_From Kanban card `c1c50d6e-f737-4689-b01c-f440e97dbc0c`, moved to the agent list._

_GitHub issue #49 — end the commit subject with `(#49)`._
