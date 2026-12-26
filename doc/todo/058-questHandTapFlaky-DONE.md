> Run with: Opus 5.6 / medium

# 🫐 Tapping where the hand points sometimes never washes an animal

Found while checking #55. No car is in it.

## What happens

`tests/e2e/quest.e2e.ts` › "the child washes the animals and the Jam King …" failed 2 of 7 runs on karel (26 Dec 2026, 0.44.1, `E2E_GPU=1`), both at line 57: for 60 seconds the test taps where the pointing hand is, about three times a second, and no wash ever starts. When it works, the whole test takes a minute. 💦 was not tried in those runs. A child who follows the hand could get stuck in the same way.

The fix of #55 changes nothing for somebody on foot. Whether the test failed before it was not measured.

## To do

1. Repeat it (`--repeat-each=6`) and save a picture, the player's place and the hand's place when it fails. The cause is not known yet.
2. To look at first: `render/marks.ts`. For 'quest' the hand goes on the animal without asking whether a tap there reaches it (`open`, `pickObject`), as it does for objects. When the animal is out of sight it points 3 blocks straight ahead, not along the path round what is in the way.
3. Mend the game if a child can get stuck, and the test only if it is the test.

## Acceptance criteria

- [ ] The test passes 20 times in a row.
- [ ] Following only the hand always gets the child to an animal.

_GitHub issue #58 — end the commit subject with `(#58)`._

## Results

**Summary** — Mended in the game (0.44.3), in the same run as #56, as its card asked. A child could get stuck in the same way as the test. The cause: a tap hit a tree instead of the animal. The ring of buttons opened round the tree, and while it was open the adventure hid its hand. With nothing to follow, nothing went on. It came from two sides:

1. The hand was on an animal that stood behind a tree. Now it is there only when a tap there reaches the animal. Otherwise it leads along the way there, as it does for objects (`render/marks.ts`). It is not put on a clean animal either, nor on a robot once robots can be tapped.
2. The hand was right, but the child ran and the camera turned before the finger came down. That can always happen, so now the hand, the strip and the prize stay while only that ring is open (`onlyRing()` in `game.svelte.ts`). A tap on the ground closes the ring.

One more fault came out of it: with a ring open at the end of the adventure, the prize card never came. Now it does.

A tap that comes too late and hits a robot still opens the robot's card. That covers the screen and has its own ✖.

**Files changed** — `src/lib/render/marks.ts`, `src/lib/render/marks.test.ts`, `src/lib/game.svelte.ts`, `src/lib/ui/QuestHud.svelte`, `src/lib/input/questTool.ts`, `tests/e2e/quest.e2e.ts`, version. For #56: `src/lib/sim/down.test.ts` is quicker (it went over 5 seconds on karel) and has a test with a roof.

**Verification** (browser on `mac` with the graphics card, the rest on karel)

- Taps on the hand alone, logged in the browser: 1 of 18 stuck before, 4 of 60 with only the first change, 0 of 120 with both.
- `npm run check`: 0 errors. `npm run test:coverage`: all 1477 pass, 99 % of the lines.
- The whole browser suite: 110 of 110 pass.
- The first version of this broke the intro: with Kopp in the child's own cell the hand vanished (5 of 6 runs stuck). The browser suite found it. Now it is mended, 5 of 5 pass, and `marks.test.ts` has the case.

**Acceptance criteria**

- [x] The test passes 20 times in a row: 20 of 20 on the final code. It now also taps a tree first. The test had a fault of its own too: it waited for exactly 3 animals in jam, and missed that when more than one was washed between two looks (2 of 14). It now asks for fewer than 4.
- [x] Following only the hand always gets the child to an animal: `marks.test.ts`, 25 islands from four sides (7 of 100 failed before), and once 300 islands.

**Deviations** — None.
