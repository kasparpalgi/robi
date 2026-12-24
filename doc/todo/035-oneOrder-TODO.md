> Run with: Opus 5.6 / high
> Machine: karel

# The same island on two computers: the server puts the commands in order

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# The same island on two computers: the server puts the commands in order

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #33 (and of #22). The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md`. This slice:

> Multiplayer what challenges?

## Analysis

- **Release it only if the race of 032 was fun for both the parent and the child.** The order is 034 → 035 → 036 → 037 → 038.
- Depends on 034.
- The connection is there and is enough: server-sent events down and POST up (`lib/together.ts`, `server/together.ts`). In 032 a step was seen on the other computer about 0.2 seconds later, over Tailscale and the open internet. No WebSocket is needed.
- What makes it possible: `sim/` changes only through commands, in ticks of 1/20 s, and takes its random numbers from the seed and the time (`rng.ts`).
- What gets in the way (looked up in 033):
  - `load()` does not give the whole state. Paths, pauses, `chatAt`, `did`, animals and undo are worked out again or empty, so a page that joins from the save differs from the first tick on. It needs all of `World` once.
  - `hashWorld()` covers only what is saved, so it notices a difference late.
  - `Math.hypot`, `sin`, `cos` and `atan2` may differ in the last digit between browsers (Chrome and Safari on an iPad), and positions depend on them.
  - `apply()` answers at once, and the tools use the answer (`taps.ts`, `objectTool.ts`, `orderTool.ts`, `raceTool.ts`, `letterTool.ts`, `play.ts`).
  - `step()` skips time after a slow frame (`MAX_CATCH_UP`). With a shared clock it has to catch up instead.

## Implementation Plan

1. A command goes to the server, which gives it a tick a little ahead and tells everybody. Each page runs the ticks up to the last one the server has named.
2. The first page (the one that `holds` the island) still saves it. The server doesn't run the simulation.
3. A page that joins gets the whole `World` from the first page through the server, and starts at that tick.
4. Own walking is felt at once: the avatar moves on the screen before the answer, and glides to the true place. Building waits for the answer (0.2 s).
5. Every 5 seconds each page tells a hash of everything, positions rounded. If they differ, the joined page gets the whole `World` again. No message to the child.
6. The other page is silent for half a second: its avatar stands still and yawns, and nobody waits for it.
7. A family member who joins may now build. A guest still only looks and races (`server/gate.ts`). `view.visitor` stays for guests.
8. Another page gets the island when the first one is gone: it has the whole world, so nothing is set aside any more.

## Acceptance criteria

- [ ] Two worlds that get the same commands through the hub have equal hashes after 10 minutes of life with robots and animals (unit test).
- [ ] A page that joins in the middle of a robot's build sees it end the same way (unit test).
- [ ] A difference made on purpose is gone within 10 seconds (unit test).
- [ ] Both build at the same time, in two browsers, and both see all of it, also after a reload (e2e).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`
- [ ] on two real devices through the address on Karel, one of them an iPad if there is one

*GitHub issue #35 — end the commit subject with* `(#35)`*.*

_From Kanban card `40acff24-08a3-43f1-9cfc-ce8a28ba7fbc`, moved to the agent list._

_GitHub issue #35 — end the commit subject with `(#35)`._
