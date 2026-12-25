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

## Results

**Summary** — 🏆 → ⛵ Saladuste saar: everybody on the island and the three robots sail to an island of snow. There are three secret places in it: a cave behind the waterfall (a chest with a snowman, which is in 🎠 at home from then on),
a hollow tree (an owl, which comes along and lives at home), and under the ice bridge (three stars for the hats). Five more stars lie about. Pictures at the top show what is still to be found, Piilu says everything aloud, and after 25 seconds without a find it leads the way.
⛵🏠 or a tap on the ship sails home. A guest who plays on the island comes along and finds things too.

**How a second island lives in the save: it does not.** It is laid over the whole shared island, as football and tag are, and is made from the same numbers on every computer. So home waits, a save on the way is home, and a reload is at home. Only `album` grows (`things` is new in it).

**Files changed**
- Created: `src/lib/sim/voyage/` (`isle.ts`, `voyage.ts`, `guide.ts`, `voyage.test.ts`), `src/lib/render/voyage/` (`index.ts`, `ship.ts`, `winter.ts`, `picture.ts`), `src/lib/input/voyageTool.ts`, `src/lib/ui/VoyageHud.svelte`,
  `tests/e2e/voyage.e2e.ts`, `tests/e2e/voyage-together.e2e.ts`, 13 recordings in `static/voice/`, and the follow-ups `054-buildOnSecondIsland.md` and `055-carStuckInQuest.md`.
- Modified: the commands `startVoyage` and `leaveVoyage` (`sim/rules.ts`, `shared/orders.ts`), what lies over the island (`sim/laid.ts`, `sim/aside.ts`, football and tag), three blocks (`sim/world.ts`), two objects (`sim/catalog/`), what is locked in 🎠 (`sim/treasure.ts`),
  the owl, the drawing, the 🏆 card, the strings, the plan and `CLAUDE.md`. Version 0.42.0.
- Deleted: none.

**Verification**
- `npm run check`: 0 errors. `npm run test:coverage`: 1396 tests pass, 99.6 % of lines (`sim/voyage` 100 %).
- `E2E_GPU=1 npm run test:e2e` on Karel, the whole suite: 103 of 106 passed, with all three new ones. The three others were run again by themselves, three times each, and pass. The whole suite was not run a second time.
  - `life.e2e.ts` and `voice.e2e.ts` did not know the snowman yet (one more thing that is locked, 31 cards instead of 30). The tests were mended.
  - `ride-together.e2e.ts`: the car stopped beside a tree and never reached the animal. That is a bug from #50: replayed in the simulation, it happens in 7 of about 230 rounds, the same rounds with and without this change. Not mended here, but filed as `055`.
- The new e2e tests ran once more on the final code and pass. Their pictures (`test-results/voyage/`) were looked at. They showed what is mended: a camera inside the roof of the cave, light through the corners of the tree, and Piilu still talking about the ship when everybody was home.
- `shared-island.test.ts` › "both pages see both in it while it drives, at every tick" went over its 5 seconds under coverage on this computer, also without this change. It has 20 now.
- Measured in the simulation: half a minute for one who knows the places, under two minutes for one who only follows Piilu. On Karel's graphics chip 26 frames a second there, 33 at home and 30 in football.
- Not tried: a real phone or two real computers, and nobody has listened to the 13 recordings.

**Acceptance criteria**
- [x] There and back, and home is exactly as it was (the same hash). `voyage.test.ts` › "home stays the same when everything is found: only the album grows" (three islands), and "somebody comes in the middle, somebody goes, and home is as it was".
  With several players: `shared-island.test.ts` › "the second island: everybody sails there, a guest finds something, and all agree". In browsers: `voyage.e2e.ts` and `voyage-together.e2e.ts`.
- [x] The second island needs no reading, and has nothing to lose. Pictures and Piilu's voice for each step, no clock, and what is found is kept at once. `voyage.test.ts` › "gives a snowman, an owl that comes along, and stars, once…" and "Piilu goes along, and shows the way to one who finds nothing".
  Whether a child understands it without help has not been tried with a child.

**Deviations**
- Nobody can build on the second island. For that it would have to be saved: `054`.
- The things to find are the same every time, and in the same places. On a later trip only the stars count again.
