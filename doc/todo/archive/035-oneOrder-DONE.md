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

## Results

**Summary** — The family's second computer now plays on the same island: it walks, builds and gives orders, and both see everything. A guest still only looks and
races. Alone on the island nothing changes: no server between the child and the game.

- **One order** (`server/turns.ts` ↔ `lib/shared-island.ts`): ten times a second the server names a turn, which is the commands since the last one and the ticks to run. Every
  page runs the same turns. The server runs no simulation.
- **Coming in** (`sim/whole.ts`): the page gets the whole `World` through the server, with paths, animals and ↶, and the turns since.
- **The same on both**: every 5 seconds a hash of everything, with positions rounded. If they differ, the joined page gets the world again. `Math.hypot` is out of the simulation.
- **Own walking** is drawn ahead of the answer (`lib/ahead.ts`). Building waits for it: about 0.1 s in the measurement below.
- **Silent for half a second**: the avatar yawns. After 3 seconds without the server a page plays on alone, and what it built meanwhile is built again on the shared island.
- **The first page goes**: the other one has the island at once and saves it. No copy is set aside for pages that shared it.

**Files changed**

- Created: `src/lib/{ahead,asks,open-island,shared-island}.ts`, `src/lib/shared-island.test.ts`, `src/lib/server/turns.ts`, `src/lib/shared/orders.ts`, `src/lib/sim/{company,hypot,whole}.ts`,
  and the follow-up `doc/todo/039-steadyE2e.md`.
- Modified: `server/together.ts` and its test, `shared/together.ts`, `lib/together.ts`, `me.ts`, `session.ts`, `play.ts`, `save-client.ts`, `game.svelte.ts`, `testHooks.ts`; `input/{taps,objectTool,orderTool,letterTool,rowTool,raceTool}.ts`;
  `render/{avatar,scene}.ts`; the routes `api/together` and `api/world`; in `sim/`: the commands `join`, `away`, `part` and `raced`, `Player.away`, and `hypot` instead of `Math.hypot`; `sim/collide.ts` (skips objects that are far away);
  `tests/e2e/together.e2e.ts`, `tests/sim-purity.test.ts`; `CLAUDE.md`, `doc/plan/10-together.md`; version 0.28.0, and `npm start` now takes messages up to 16 MB (the whole world).

**Verification**

- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test` with coverage, on the Mac: 70 files, 1101 tests, 99.5 % of lines.
- [ ] `npm run test:e2e` with `E2E_GPU=1`, on the Mac: **75 of 77 in the last run.** `wish` (the treehouse) and `building` (48 blocks) failed. In the run before, `intro` (the first five minutes) hung and `wish` failed.
  All three also fail now and then on the commit before this one (`ef08725`), run beside it: `building` 5 of 10 (2 of 10 here), `wish` 4 of 4 (4 of 4), `intro` 1 of 11 (4 of 13). `intro` failed more often here, but the
  avatar and Piilu take the same way in both, so it looks like chance. That is not proven. Follow-up: `039-steadyE2e.md`. The three tests of `together.e2e.ts` passed each time.
- [x] Chrome and WebKit (the engine of Safari on an iPad) on one island for 50 seconds, both building, walking and jumping, with animals and robots: 11 of 11 hashes equal, a block is there after 0.1 s (at most 0.12 s), and
  the world was sent once. With Chrome on Karel and WebKit on the Mac: 2 of 2 equal. Karel has no graphics card and draws one picture in 2.5 seconds, so that says little.
- [ ] **On two real devices through the address on Karel: not done.** The game there is still 0.27.0, see below.
- [x] Read through for security: only the family's pages can send commands or a world, the shape of each is checked, and a guest's message is at most 10 kB.

**Acceptance criteria**

- [x] Equal hashes after 10 minutes of life: `shared-island.test.ts` › "is the same after ten minutes of life, whatever the two do" (compared each minute, and the world was sent only once).
- [x] Joining in the middle of a build: `shared-island.test.ts` › "one who comes in the middle of a build sees it end the same way".
- [x] A difference made on purpose is gone within 10 seconds: `shared-island.test.ts` › "a difference in … is gone within 10 seconds".
- [x] Both build at the same time, in two browsers, also after a reload: `together.e2e.ts` › "two of the family build on the same island at the same time, and it is there after a reload".

**Deviations**

- **"Release it only if the race of 032 was fun"**: the card on the agent list was taken as the word to build it. It is not released: the game on Karel is not updated. When you want it, and nobody is playing, the commands are in
  `scripts/README.md` › On Karel › Update it. Then open the family's link on two devices, and build on both.
- A command gets no tick "a little ahead": it is in the next turn, and pages run a turn as soon as it comes.
- A race is only on the page of the one who runs. For the others that avatar yawns, and life on the island goes on.
- Still to come: ↶ is one for both, so it may take back what the other one built (036). A second player has no letter questions and no time limit (037).
