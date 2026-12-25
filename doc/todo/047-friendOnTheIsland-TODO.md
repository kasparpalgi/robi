> Run with: Opus 5.6 / high
> Machine: karel

# A friend from another home plays on the same island

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# A friend from another home plays on the same island

Follow-up of #46. **The parent decides first**: this lets whoever has the guest link into the child's island while the child is there.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* they "explore and complete adventures together (up to 4 players)" and "help each other".

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

A guest (`GUEST_LINK`) looks, races and plays "Loe ja leia". They can start 🫐 Moosiseiklus only on their own page, alone, because a guest's commands never reach the shared island (`server/gate.ts`, `server/turns.ts`). The family's own devices already play the adventure together.

## To do

1. A guest page may be `playing`: it gets the turns and the whole world, as one that has joined, but the server takes only these commands from it: `walkTo`, `steer`, `wash`, `wear`, `chooseAvatar`. No blocks, objects, robots, ↶ or ✋. The list is on the server (an allowlist, zod-checked), not only hidden buttons.
2. A guest is never the one who gives the world to others, never the owner or the heir, and never saves. When the last of the family leaves, the guest goes back to looking.
3. The child lets them in: a question with the guest's face, ✔ or ✖, as in `ui/AskCard.svelte`. A switch at `/vanem`, **off** by default.
4. Up to 4 on the island. Check that 💦 sends each to another animal, and that the strip at the top still fits a phone.

## Acceptance criteria

- [ ] A guest washes an animal on the child's island, and both pages have the same hash after the round.
- [ ] A guest's `placeBlock`, `assignTask` and `undo` are refused by the server, also when they are sent by hand.
- [ ] With the switch off, everything is as before.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #47 — end the commit subject with* `(#47)`*.*

_From Kanban card `13b6ff04-7e7d-40b0-afa3-ff765525c601`, moved to the agent list._

_GitHub issue #47 — end the commit subject with `(#47)`._
