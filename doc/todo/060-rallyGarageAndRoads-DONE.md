> Run with: Opus 5.6 / high
> Machine: karel

# 🏎️ The rally grows: choose a car, and new roads

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏎️ The rally grows: choose a car, and new roads

Follow-up of #59, which built the rally: one road in an autumn forest, against Kopp or a friend.

## Original Requirement

\[NEVER REMOVE\]

From #59 "Final finetune": "What to make better? What could be fixed better? What cool in rally experience could be added or in better/cooler visual side?"

## To do, the most fun for the work first

1. **Garage.** Before the start the child chooses a car: a buggy, a truck with big wheels, a racing car, and its colour. They only look different and drive the same. Kept on the child's profile. Stars from the races can open more.
2. **Two more roads**, with rules from the same few pieces (`TYRES`, `MUD`, `ARROWS`, `HUMP` in `sim/races/rally.ts`): **snow** (ice instead of mud: the car slides) and **night in the desert** (lamps on, cactuses, a rope bridge). The road becomes data, and `render/rally/` draws any of them.
3. **Your own best run** as a see-through car that drives along, when the child likes. No numbers and no clock on the screen (`doc/plan/01-product.md`).
4. **Cones that fly** when a car touches them, and a horn 📯 that makes the animals hop.

## Acceptance criteria

- [ ] A child who only taps still wins ⭐ on every road, and the difficulty test in `race.test.ts` covers each
- [ ] Against a friend both see the car the other one chose
- [ ] The island is exactly as it was afterwards

*GitHub issue #60 — end the commit subject with* `(#60)`*.*

_From Kanban card `175e6182-4b01-49d9-beb2-c9035d8895d3`, moved to the agent list._

_GitHub issue #60 — end the commit subject with `(#60)`._

## Results

**Summary** — The rally now begins in a garage, has three roads, cones and a horn, and can bring the child's own best run along.

- **Garage** (`GarageCard.svelte`): buggy, truck with big wheels, racing car, eight colours. Stars from the races open two more: a fire engine (4 ⭐) and a jam car (8 ⭐). They only look different. The choice is kept in the child's profile.
- **Roads are data** (`sim/races/roads.ts`): the forest, **snow** (snowmen for tyres, ice on which the car slides) and the **desert at night** (cactuses, lamps, headlights, stars, a rope bridge over a canyon). The rules and `render/rally/` read the same data.
- **👻 The best run**: a won race is written down for each road and number of stars, and drives along see-through when the child has turned it on. No numbers, no clock.
- **Cones** fly when a car touches them and do not slow it. **📯** (a button, or the jump key) makes the animals hop.
- **Against a friend** each brings their own car (✔ leads to the garage first), and the road is the one of whoever asked. When the invitation is taken back meanwhile, the garage shuts.

**Files changed**

- Created: `shared/garage.ts`, `sim/races/{roads,run}.ts`, `render/rally/{bodies,looks,walls,parts,cones,ghost}.ts`, `input/garageTool.ts` + test, `ui/GarageCard.svelte`, `tests/e2e/rally-together.e2e.ts`, 12 recordings in `static/voice/`.
- Renamed: `render/rally/forest.ts` → `land.ts` (any land).
- Modified: the race rules (`sim/race.ts`, `sim/races/rally.ts`, `sim/course.ts`, `sim/challenge.ts`), the profile, the messages between two computers, `raceTool.ts`, `RaceHud.svelte`, `FriendCard.svelte`, the sky, sounds and thumbnails, texts, tests, `CLAUDE.md`, `doc/plan/01-product.md`, `doc/plan/12-adventures.md`, the maker's prompt. Version 0.46.0.

**Verification**

- `npm run check`: 0 errors. Prettier: clean.
- `npm run test:coverage` on the Mac: 1,533 of 1,533 passed, 99.64 % of lines in `sim/`.
- `E2E_GPU=1 npm run test:e2e` on the Mac, in two halves: 57 of 57 and 56 of 56 passed (4.5 and 6.7 minutes).
- Looked at in Chrome: every road at six places, the garage at 1280×800 and 844×390, all five cars, the end of a race. 60 pictures a second on each road on the Mac (M1). Not measured on the MateBook (not reachable) or on Karel.

**Acceptance criteria**

- [x] A child who only taps still wins ⭐ on every road, and the difficulty test in `race.test.ts` covers each — `src/lib/sim/race.test.ts` runs both for the forest, the snow and the desert. In the browser a child wins the forest with taps only (`race.e2e.ts`, rally).
- [x] Against a friend both see the car the other one chose — `tests/e2e/rally-together.e2e.ts` (two browsers: truck against racing car, in the desert) and `server/together.test.ts`.
- [x] The island is exactly as it was afterwards — `race.test.ts` on each road, and both e2e tests compare the blocks.

**Deviations**

- `TYRES`, `MUD`, `ARROWS` and `HUMP` are no longer constants in `rally.ts`: they are fields of each road.
- Kopp drives a light blue buggy when the child has chosen yellow, so the two are never mixed up.
