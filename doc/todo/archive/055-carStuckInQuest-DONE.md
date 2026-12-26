> Run with: Opus 5.6 / medium
> Machine: dell

# 🚗 In Moosiseiklus the car sometimes stops for good on its way to an animal

Follow-up of #51, found while checking it. The bug is older: it came with #50.

## Original Requirement

[NEVER REMOVE]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." From #50: one drives with 💦 to the next animal, and the one beside washes it.

## What happens

Two sit in the car, 🫐 is on, and the driver presses 💦. Now and then the car stops on the way and never gets any further, however often 💦 is pressed. With the keys one can still drive on.

`tests/e2e/ride-together.e2e.ts` failed by it once in seven runs on 26 Dec 2026 ("Timeout 200000ms … Expected p2"), in a whole suite. The picture showed the car standing beside a tree.

Replayed in the simulation alone (`createWorld(1 + (i % 40) * 977)`, `wake`, 20 + 7 i ticks, a car beside `p1`, both get in, `startQuest`, and `wash` from both every second): in 7 of 234 rounds nothing was washed within 200 seconds,
while half of the rounds needed 11 seconds or less. It is the same with and without #51. Some of the rounds: i = 26, 108, 139, 145, 221, 223, 224. In each the driver has a path, and the car does not move.

## To do

1. Replay one of those rounds and see what stops the car. To look at first: `findPath` is made for somebody on foot, while a car is wider (`HALF` in `sim/drive/trip.ts`), and `roll` throws the path away when the car did not move. Then 💦 finds the same path again. It may also wait for a robot at work (`ahead`).
2. Mend it in `sim/drive/`, for a tap on the ground too, not only for 💦.
3. A test in `drive.test.ts` that replays the rounds above.

## Acceptance criteria

- [ ] In 200 such rounds the car always gets to an animal.
- [ ] It still waits for people and for robots at work, and does not drive into the water.

_GitHub issue #55 — end the commit subject with `(#55)`._

## Results

**Summary** — The car gets to an animal every time now. It was not its width: three other things kept it from getting there.

- **It turned back and forth (💦):** 💦 takes last what somebody else is washing, so that two spread out. For the driver that was also what the one beside aimed at. So the car went to the other animal, the hose changed its mind on the way, and the next 💦 turned the car round. Two in one car now go for the same one (`nearestDirty`).
- **It stood at the water (a tap too):** the way went through shallow water, where a car does not go. It stopped at the shore, and the next tap found the same way. Now the way goes round the water, or ends beside it.
- **It stood behind a robot at work (a tap too):** the way went straight through the robot. Now it goes round whoever stands there. The car still stops for anybody who comes in front of it.

**Files changed**

- Modified: `src/lib/sim/quest/wash.ts`, `src/lib/sim/path.ts` (`shut`: cells it never stands in), `src/lib/sim/drive/` (`seats.ts`, `trip.ts`, `water.ts`, `drive.test.ts`), `CLAUDE.md`, `doc/plan/12-adventures.md`, the version (0.44.1).

**Verification**

- [x] In 200 such rounds the car always gets to an animal: 234 of 234, the slowest in 4.25 seconds (before: 3 never, others up to 145 seconds).
- [x] It still waits for people and for robots at work, and does not drive into the water: the old tests and two new ones.
- Taps on the ground, alone: 2000 random ones on 80 islands. 114 got stuck before, none now. (The last run also pushed the car off the middle of its cell with the keys first.)
- `drive.test.ts` replays nine rounds. On the old code four of them fail, and so does the robot test. The water test fails when the water rule is taken out.
- `npm run check`: no errors. `npm test`: all pass, 99.6 % of the lines in `sim/` covered.
- **Not confirmed in the browser:** `ride`, `ride-together`, `quest` and `quest-together` ran on the Dell (software rendering): 2 of 7 passed. The same five fail at the same lines without this change: pages are not ready in time there. `ride-together` did not get as far as the driving. The MateBook was offline; worth a run there when it is back.

**Deviations**

- The rounds that got stuck here were 105, 135 and 223, not quite those listed, because the car was put on another spot beside `p1`. The listed ones are in the test too.
