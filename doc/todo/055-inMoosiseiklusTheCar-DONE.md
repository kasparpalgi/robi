> Run with: Opus 5.6 / medium
> Machine: karel

# 🚗 In Moosiseiklus the car sometimes stops for good on its way to an animal

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / medium

# 🚗 In Moosiseiklus the car sometimes stops for good on its way to an animal

Follow-up of #51, found while checking it. The bug is older: it came with #50.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." From #50: one drives with 💦 to the next animal, and the one beside washes it.

## What happens

Two sit in the car, 🫐 is on, and the driver presses 💦. Now and then the car stops on the way and never gets any further, however often 💦 is pressed. With the keys one can still drive on.

`tests/e2e/ride-together.e2e.ts` failed by it once in seven runs on 26 Dec 2026 ("Timeout 200000ms … Expected p2"), in a whole suite. The picture showed the car standing beside a tree.

Replayed in the simulation alone (`createWorld(1 + (i % 40) * 977)`, `wake`, 20 + 7 i ticks, a car beside `p1`, both get in, `startQuest`, and `wash` from both every second): in 7 of 234 rounds nothing was washed within 200 seconds, while half of the rounds needed 11 seconds or less. It is the same with and without #51. Some of the rounds: i = 26, 108, 139, 145, 221, 223, 224. In each the driver has a path, and the car does not move.

## To do

1. Replay one of those rounds and see what stops the car. To look at first: `findPath` is made for somebody on foot, while a car is wider (`HALF` in `sim/drive/trip.ts`), and `roll` throws the path away when the car did not move. Then 💦 finds the same path again. It may also wait for a robot at work (`ahead`).
2. Mend it in `sim/drive/`, for a tap on the ground too, not only for 💦.
3. A test in `drive.test.ts` that replays the rounds above.

## Acceptance criteria

- [ ] In 200 such rounds the car always gets to an animal.
- [ ] It still waits for people and for robots at work, and does not drive into the water.

*GitHub issue #55 — end the commit subject with* `(#55)`*.*

_From Kanban card `9557eb84-bd50-4b2b-815d-874302bdd4a1`, moved to the agent list._

_GitHub issue #55 — end the commit subject with `(#55)`._

## Results

**Summary** — Already complete in `a2650e8` (version 0.44.1, 2026-12-26), before this run began. The same request had been queued twice: as a file for the Dell (`archive/055-carStuckInQuest-DONE.md`, where the causes and the fix are) and as this Kanban card. Nothing was left to build, so this run checked it again, also in the browser, which the first run could not.

**Files changed** — this file (renamed), and the follow-up `058-questHandTapFlaky.md` for the Backlog. No code, so no new version.

**Verification** (on karel with Node 26; `mac` and `mate` could not be reached)

- `npm run check`: 0 errors. `npm test`: all 1470 pass.
- The 234 rounds of this file replayed in the simulation: 234 of 234 get to an animal, the slowest in 4.25 seconds.
- Browser on the graphics card, `ride`, `ride-together`, `quest` and `quest-together`: 6 of 7 pass, `ride-together` (which found this bug) among them, run once.
- **One browser test fails now and then:** "the child washes the animals and the Jam King …" in `quest.e2e.ts`, 2 of 7 runs. It is on foot, where the fix changes nothing. Cause not known: `058-questHandTapFlaky.md`.
- The rest of the browser suite was not run, as no code changed.

**Acceptance criteria**

- [x] In 200 such rounds the car always gets to an animal: 234 of 234. Nine of them are in `drive.test.ts`.
- [x] It still waits for people and for robots at work, and does not drive into the water: in `drive.test.ts`, "stops for whoever stands in front …", "goes past a robot at work in the next lane, waits for one in front …", "a tap drives round a pond, and not into it" and "goes up a step, and not through a wall or into the water".

**Deviations** — None.
