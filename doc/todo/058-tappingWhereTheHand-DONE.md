> Run with: Opus 5.6 / medium
> Machine: karel

# 🫐 Tapping where the hand points sometimes never washes an animal

## Original Requirement

[NEVER REMOVE]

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

*GitHub issue #58 — end the commit subject with* `(#58)`*.*

_From Kanban card `575c2744-3674-48c8-a6eb-bf2a73ed898e`, moved to the agent list._

_GitHub issue #58 — end the commit subject with `(#58)`._

## Results

**Summary** — Already complete in `962fe8c` (0.44.3), before this run began. This file is the same card and the same issue, queued a second time. The cause, the fix and the measurements are in `archive/058-questHandTapFlaky-DONE.md`. Nothing was left to build.

**Files changed** — only this file. No code, so no new version.

**Verification** — `962fe8c` is on `origin/main`, and nothing outside `doc/` has changed since. `src/lib/render/marks.test.ts` run again now: 6 of 6 pass. The browser test was not run again, because the code is the same as in the 20 of 20 below.

**Acceptance criteria**

- [x] The test passes 20 times in a row: 20 of 20 on this code, measured in the run that made `962fe8c`, not again here.
- [x] Following only the hand always gets the child to an animal: `marks.test.ts` (25 islands from four sides), passed again now.

**Deviations** — None.
