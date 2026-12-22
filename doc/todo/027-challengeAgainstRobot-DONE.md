> Run with: Opus 5.6 / high

# 🏆 A challenge against a robot: a goal, a winner, and how hard it is

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high Machine: dell

# 🏆 A challenge against a robot: a goal, a winner, and how hard it is

## Original Requirement

Follow-up of #26. From that request:

> Where is the instructions what is the goal that must be achieved in the game or where is the challenge part that must be completed to not have to start all over. There then in the future task multiplayer will be planned but even before challenging with each other shall be with machine and ability to set difficultly.

## Analysis

- Today the game has no goal on purpose: `doc/plan/README.md`, pillar 3, "no game over". This card adds a goal beside the free island. **Only the challenge can be lost and started again. The island and what was built on it never are.**
- First proposal, **"Kes jõuab enne?"** (who is first?): the child and Kopp each build a tower on a marked spot. The first to reach the flag at the top wins. It uses what the child can already do (🧱 and a tap) and what Kopp can already do (a build job).
- **The goal is shown before the start, without reading:** a picture of the finished tower, the two spots, one spoken line from Kopp, then 3-2-1. During the race, two rising bars show who is ahead.
- **Difficulty:** ⭐ / ⭐⭐ / ⭐⭐⭐, chosen by the child on the same card. It sets how fast Kopp builds and how high the tower is. The last choice is saved with the world.
- **Losing:** Kopp says something kind, and one big 🔁 starts the same challenge again. Winning gives a 🏆 and opens the next star.
- After either one, the race towers go away and the blocks that were there before come back.
- The rules go in `src/lib/sim/` as a world event in steps, as in `sim/onboarding.ts`. The rivals are "sides", so that a second child can take Kopp's place in the multiplayer task (#22).

Questions for the parent (a comment on the card is enough; without one, the answers in brackets are used):

1. Is it all right that the child can lose a challenge? (yes, only the challenge, and 🔁 is always there)
2. Is the tower race the right first one? Others: find the chest before Piilu, harvest more carrots than Tilk. (tower)

## Acceptance criteria

- [ ] After the first five minutes there is a 🏆 button. It opens a card with the picture of the goal and three difficulties.
- [ ] A child who can't read knows what to do from the picture and the spoken line.
- [ ] The child can win and can lose. Losing offers 🔁, and nothing on the island changes.
- [ ] ⭐ can be won by a six-year-old, and ⭐⭐⭐ is hard for an adult. The speeds are numbers in one place.
- [ ] Leaving in the middle (✖, a reload, the end of the session) puts the island back as it was.

## Verification

- [ ] Unit tests: win, lose, again, leave in the middle, each difficulty, the island's blocks the same before and after
- [ ] e2e: one race won and one lost
- [ ] the parent and the child play one of each difficulty

*GitHub issue #27 — end the commit subject with* `(#27)`*.*

_From Kanban card `8e6f0d7f-90dc-4806-9c47-34bb5f354545`, moved to the agent list._

_GitHub issue #27 — end the commit subject with `(#27)`._

## Results

**Which version was built.** This file came from the Kanban card, which held an older text. Commit `faeb5fe` (22 Dec 2026, 21:34) has the
parent's later answers: running and jumping, never only clicking on one spot, and easier after losses. That newer version was built.
It covers everything above, and its two extra criteria are in the list below.

**Summary.** 🏆 (beside 💡) opens a card with a picture of the goal and ⭐, ⭐⭐ and ⭐⭐⭐, and Kopp says what to do. Then 3-2-1, and the child and Kopp
race in two lanes: run to the pile, take a block, jump over the step, put it on the tower. Two bars show who is ahead and a hand shows
where to run next. A win gives 🏆 and opens the next stars. A loss gets a kind word and a big 🔁.

- **The island is safe.** The course is laid over it near the avatar, where it is least in the way, so a full island still has room for one.
  Before that the whole island is copied. A save always writes the copy, and the end of the race puts it back. Everything else waits.
- **Tapping needs a jump too:** a tap runs up to the step, and the next one jumps over it.
- **How hard it is** is in one place, `src/lib/sim/challenge.ts`. Measured with simulated players:

| | Blocks | Kopp needs | Perfect run | Still wins when thinking at every turn for |
| --- | --- | --- | --- | --- |
| ⭐ | 4 | 43 s | 12 s | 3 s |
| ⭐⭐ | 6 | 37 s | 19 s | 1 s |
| ⭐⭐⭐ | 8 | about 28 s | 26 s | less than 0.3 s |

- From the 2nd loss in a row, each loss makes Kopp 15 % slower at those stars. A win takes one step back. Leaving is not a loss.

**Files changed**
- New: `sim/race.ts`, `sim/course.ts`, `sim/challenge.ts`, `sim/race.test.ts`, `input/raceTool.ts`, `render/race.ts`, `render/racePicture.ts`,
  `ui/ChallengeCard.svelte`, `ui/RaceHud.svelte`, `ui/Hand.svelte` (the pointing hand, taken out of `Onboarding.svelte`), `tests/e2e/race.e2e.ts`, 13 recordings.
- Changed: the commands, the tick, the save (`challenge`, with a default for older worlds), the camera, avatar, robots and thumbnails, the
  robot bar, the line bank, `CLAUDE.md`, `doc/plan/` (README, 01, 05). Version 0.20.0.

**Verification** (on `mate`, Node 26)
- `npm run check`: 0 errors, 0 warnings. Unit tests: 876 of 876. Line coverage in `sim/`: 99 %, the new files 98–100 %.
- Browser tests (55): 50 passed in the full run. The other five, run again in a smaller run:
  - the won race: a mistake in the new test, fixed, and passes;
  - the frame rate with 500 blocks (36.0 against a limit of 36.8 fps) and the treehouse wish: pass;
  - `robots.e2e.ts` "row by row" fails now and then, also without this change (1 of 6 on the old code, 0 of 6 on the new);
  - `building.e2e.ts` "all 12 colours" fails on `mate` with and without this change. It passed on `karel`.
- Looked at in Chrome: the card, countdown, race, win, loss and tallest tower at 1280 × 720, and the card and race at 844 × 390 (phone).

**Acceptance criteria**
- [x] After the first five minutes there is a 🏆 button. It opens a card with the picture of the goal and three difficulties. (`race.e2e.ts`, `intro.e2e.ts`)
- [x] A child who can't read knows what to do from the picture and the spoken line. (picture, `kopp.raceGoal`, the hand. Only a real child can prove it)
- [x] The child can win and can lose. Losing offers 🔁, and nothing on the island changes. (`race.test.ts`, `race.e2e.ts`)
- [x] Winning takes running, jumping and placing, with the keys, by tapping or with the joystick. (Won with the keys and with taps. The joystick
  and its jump button send the same command as the keys, but no whole race was played with them)
- [x] After 2 losses in a row the next race is easier, and easier again until the child wins. It never says so. (`race.test.ts`)
- [x] ⭐ can be won by a six-year-old, and ⭐⭐⭐ is hard for an adult. The speeds are numbers in one place. (simulated players, the table above)
- [x] Leaving in the middle (✖, a reload, the end of the session) puts the island back as it was. (`race.test.ts`, `race.e2e.ts`)
- [ ] The parent and the child play one of each difficulty. **For the parent:** if a star feels wrong, change its numbers in `sim/challenge.ts`.

**Deviations**
- A block is taken and placed by coming close enough, with no extra tap, so that the keys, taps and the joystick all work the same way.
- ⭐⭐ and ⭐⭐⭐ are closed until the stars before them are won, as the analysis says. To try ⭐⭐⭐, first win ⭐ and ⭐⭐.
