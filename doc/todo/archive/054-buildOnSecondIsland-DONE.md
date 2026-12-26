> Run with: Opus 5.6 / xhigh
> Machine: dell

# 🏔️ Build on the second island, and something to do there that home does not have

Follow-up of #51.

## Original Requirement

[NEVER REMOVE]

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

_GitHub issue #54 — end the commit subject with `(#54)`._

## Results

**Summary** — One can build on the snow island now, and go down its mountain on a sledge. (Asked first: "Build there".)

- **Building:** 🎠, 🧱 and ↶ are there as at home. What is built is there on the next voyage, also after a reload, and what was watered is ripe.
- **The save:** `isle`, beside home, holds only what differs from the island as it is made (about 1 KB). It is `null` in an older save and on an island where nobody has built. ↶, the marks and "may I take this away?" begin anew on each voyage, and those of home wait.
- **Nobody shuts anything in:** the harbour, the secret places, the stars and the sledge run stay as they are. Whatever else would close the last way to one of them is taken back at once, also by ↶, and Piilu says why. Who sits in a pit or behind walls is put on top of what is round them within about a second.
- **🛷:** up the mountain and down it in eight seconds, past a star, off a ramp and out on the frozen lake. Everybody can go at once, a guest too.
- Piilu calls the child away only after 25 seconds without a find, a block or a ride.

**Files changed**

- Created: `src/lib/sim/blocks.ts` (from `serialize.ts`), in `src/lib/sim/voyage/`: `built.ts`, `line.ts`, `run.ts`, `sled.ts`, `ways.ts`, `testing.ts` and tests, `src/lib/render/voyage/sledge.ts`, five recordings, `doc/todo/056-stuckOnOwnTower.md` (Backlog).
- Modified: `sim/` (`commands`, `rules`, `serialize`, `whole`, `path`, `ride`, `tick`, `collide`, `catalog/`, `drive/trip`, `voyage/`), `shared/save.ts`, `shared/orders.ts`, `server/door.ts`, `shared-island.ts`, `game.svelte.ts`, `play.ts`, `input/` (`taps`, `objectTool`, `voyageTool`), `render/` (`avatar`, `scene`, `voyage/index`), `ui/VoyageHud.svelte`, the lines, the e2e tests, `CLAUDE.md`, `doc/plan/` (05, 10, 12), the version (0.44.0).

**Verification**

- [x] Built there is there on the next trip, and home has the same hash (3 seeds, without `isle`, which is what grows), the same clock and the same save. In the browser too.
- [x] An older save opens as before.
- [x] Nobody can shut a secret place, or themselves, in: walls round the tree, the waterfall, the bridge and the harbour, ↶, pits down to the bottom, a house without a door.
- `npm run check`: no errors. `npm test`: all 1459 pass, 99.6 % of the lines in `sim/` covered.
- Browser suite on the MateBook (graphics card): 108 of 109 passed. The one that failed, "a child builds with all 12 colours", is not from this change: replayed without a browser 180 times, it got stuck in the same 46 runs on `main`. Why, and what to do: `056`.
- After the last changes (🛷 beside Piilu's words on a phone, no snow from the air) the voyage tests ran again on the MateBook: 3 of 4 passed. The phone one tapped a spot of the ship that most likely lay under the moved 🛷. The test now takes only a spot that no button covers, and passes on the Dell (software rendering). The MateBook went offline before it could be repeated there.
- Screenshots looked at: building, the catalogue, the ride and the phone.

**Deviations**

- The robots do no work on the snow island: they come along, and Piilu shows the way.
- `findPath` no longer steps up where there is a block right over the head. A body could not do it either, and it stood there.
- On the snow island ⛵🏠 moved to the top left, because 🎠 and 🧱 are on the right.
