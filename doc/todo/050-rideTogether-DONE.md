> Run with: Opus 5.6 / high
> Machine: karel

# 🚗 One drives, the other has the water

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🚗 One drives, the other has the water

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends "ride vehicles together", and one can "drive vehicles and solve little challenges".

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

The car, the boat, the balloon and the rocket are ridden alone (`Player.ride`, `sim/ride.ts`).

## To do

1. A second player taps a car or a boat that somebody is in, and sits beside. The driver steers. Either one can get out.
2. In 🫐 Moosiseiklus the one beside washes from the car (`sim/quest/wash.ts`), which goes faster than on foot.
3. Little challenges for the car: a ramp, a row of cones and a puddle, built by Kopp from the command builder (`sim/robots/menu.ts`).

## Acceptance criteria

- [ ] Two pages see both in the same car while it drives (the same hash).
- [ ] A driver who leaves the game does not take the other along, or leave them stuck.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #50 — end the commit subject with* `(#50)`*.*

_From Kanban card `91188a42-0fe7-4ff3-a63e-6ffd43b034d9`, moved to the agent list._

_GitHub issue #50 — end the commit subject with `(#50)`._

## Results

**Summary** — A tap on the car or the boat gets in, and the avatar drives: with the keys, the stick, or a tap on the ground. A second player taps the same one and sits beside. 🚪 (or a tap on
one's own car) gets either one out. In 🫐 Moosiseiklus the driver's 💦 drives to the next animal, and the one beside washes from the car with twice the water, on and on. Kopp builds a ramp (the car flies),
a row of cones (he cheers for three in a row, each on the other side) and a puddle (splash) from the command builder. The car waits for people, animals and idle robots hop aside, and a cone that falls stands up again.
A guest whom the child has let in sits beside one of the family, and does not drive.

**Files changed**
- Created: `src/lib/sim/drive/` (`seats.ts`, `trip.ts`, `tricks.ts`, `water.ts`, `drive.test.ts`), `src/lib/input/rideTool.ts`, `src/lib/render/rides.ts`, `src/lib/ui/RideHud.svelte`,
  `tests/e2e/ride.e2e.ts`, `tests/e2e/ride-together.e2e.ts`, 11 recordings in `static/voice/`.
- Modified: the commands `sit` and `getOut` (`sim/rules.ts`, `shared/orders.ts`, `server/door.ts`), washing (`sim/quest/wash.ts`), three objects (`sim/catalog/vehicles.ts`) and three blueprints
  (`sim/blueprints/ground.ts`), body width in `sim/collide.ts` and `sim/path.ts`, undo (`sim/marks.ts`), races, football and leaving, the drawing, the strings, the plan and `CLAUDE.md`. Version 0.41.0.
- Deleted: none.

**Verification**
- `npm run check`: 0 errors. `npm run test:coverage`: 1365 tests pass, 99.6 % of lines (`sim/drive` 99 %).
- `E2E_GPU=1 npm run test:e2e`, the whole suite: 101 of 103 passed. The two others were mended and not run in a second whole suite, but by themselves, three times each, and pass:
  `voice.e2e.ts` counted 27 object cards (now 30), and `robots.e2e.ts` › the house failed by chance, because it asked in two steps whether Kopp still builds and whether there are flowers.
- The new e2e tests also passed three times in a row, and their pictures (`test-results/ride/`) were looked at. They showed what is mended: a robot in the next lane stopped the car for good, 🚪 lay over what a robot says, and
  the legs of the one beside stuck out of the door.
- Not tried: a real phone or two real computers, and nobody has listened to the 11 recordings.

**Acceptance criteria**
- [x] Two pages see both in the same car while it drives (the same hash). `shared-island.test.ts` › "both pages see both in it while it drives, at every tick": 159 ticks in 16 seconds of driving, the same hash of the whole island at each
  (without the keys that are down: one page may have heard the next order already), the complete hash at the end, and nothing had to be sent again. In two browsers: `ride-together.e2e.ts`.
- [x] A driver who leaves the game does not take the other along, or leave them stuck. `shared-island.test.ts` › "a driver who leaves the game…" and "a driver whose computer falls silent…", `drive.test.ts` › "a driver who is not there any more",
  and `ride-together.e2e.ts`, where the driver's browser is closed while it drives.

**Deviations**
- "Today" says that the car and the boat are ridden alone. They were not: a tap only played an animation on the spot. So driving itself was built too. The balloon and the rocket are as they were.
- The ramp, the cones and the puddle are also objects in 🎠, so they can be moved and painted like the rest (30 objects instead of 27).
- A boat that stands on land still only plays its animation.
