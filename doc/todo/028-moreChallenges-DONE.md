> Run with: Opus 5.6 / medium
> Machine: karel

# More challenges, and a row of goals to complete

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / medium

# More challenges, and a row of goals to complete

## Original Requirement

Follow-up of #26. From that request:

> … what is the goal that must be achieved in the game or where is the challenge part that must be completed … even before challenging with each other shall be with machine and ability to set difficultly.

## Analysis

- Depends on 027 (the first challenge) and on the child having played it. Look at what they liked before choosing.
- Ideas: find the chest before Piilu, harvest more carrots than Tilk before sunset, build a bridge before the boat comes.
- A row of goals: a page with a picture for each challenge and the stars won so far, so the child sees what is left.
- Each challenge works with "sides", so the multiplayer task (#22) can reuse it with two people.

## Acceptance criteria

- [ ] At least two more challenges, each with three difficulties and its own picture and spoken goal.
- [ ] The 🏆 card shows all challenges and the stars won, and they are saved with the world.
- [ ] Losing one never changes the island.

## Verification

- [ ] Unit tests for each: win, lose, leave in the middle
- [ ] the parent and the child play each one

*GitHub issue #28 — end the commit subject with* `(#28)`*.*

_From Kanban card `520f2c8b-569b-4fde-9c32-e1fc45dc246e`, moved to the agent list._

_GitHub issue #28 — end the commit subject with `(#28)`._

## Results

**Which version was built.** The Kanban card held an older text. Commit `65cdb2a` (22 Dec 2026, 22:34) has the parent's later answers: the
difficulty is set at `/vanem` with nothing locked, and each challenge trains another movement. The card's text replaced them two minutes
later (`22d745c`). The newer version was built, as in 027. It covers everything above, and its two extra criteria are in the list below.

**Summary.** 🏆 now opens a row of three races, each with its picture, its robot and the stars won. It starts on the race with the fewest
stars. The first tap on a picture says what to do, and the second one (▶) starts it.

| Race | Against | Trains | What to do |
| --- | --- | --- | --- |
| Torn (027) | Kopp | jumping | block, over the step, onto the tower |
| Porgandid | Tilk | steering and aiming | round the hay to the ripe bed, which is somewhere else each time |
| Kuld | Piilu | timing | gold from the chest to home, through two gates that open and shut in turn |

- **Difficulty:** "Võistluste raskus 🏆" at `/vanem`, for all three races. A game that is already open gets it after a reload. A win gives
  as many stars as were set. The game still gets easier by itself after two losses in a row, now for each race on its own.
- **How hard it is** is in `src/lib/sim/challenge.ts`. Measured with simulated players that tap where the hand points:

| | To win | The robot needs | Perfect run | A child who thinks 1 s / 2.5 s each time needs |
| --- | --- | --- | --- | --- |
| Porgandid ⭐ / ⭐⭐ / ⭐⭐⭐ | 5 / 7 / 10 | 32 / 21 / 14 s | 6 / 7 / 11 s | 12 / 16 / 24 s, 20 / 27 / 39 s |
| Kuld ⭐ / ⭐⭐ / ⭐⭐⭐ | 2 / 3 / 5 | 42 / 38 / 37 s | 13 / 15 / 28 s | 19 / 37 / 46 s, 37 / 42 / 56 s |

- **For #22:** a race is one file in `src/lib/sim/races/`, and both lanes follow the same rules. A robot's side can become a second child.
- The walls now hold the child in the lane, in all three races. Before, a jump could lead out of the tower course.
- Older saves keep the stars won in the tower race.

**Files changed**
- New: `sim/races/` (`types`, `tower`, `carrots`, `chest`, `index`), 9 recordings.
- Changed: `sim/race.ts`, `course.ts`, `challenge.ts` (now for any race), the save (`challenge` for each race), the settings (`raceLevel`),
  `/vanem`, `/api/play`, the 🏆 card, the race screen, the pictures, the path-finding (can stay inside a lane), the line bank, the tests,
  `CLAUDE.md`, `doc/plan/` (01, 05, 06). Version 0.21.0.
- Deleted: the 4 recordings about locked stars.

**Verification**
- `npm run check`: 0 errors, 0 warnings. Unit tests (on `mate`): 894 of 894. Line coverage in `sim/`: 99 %, the race files 98–100 %.
- Browser tests: 59 of 59 (28 on `mate`, 31 on `mac`). All three races are won there by tapping where the hand points.
- After that run only the look of the 🏆 card changed (▶ in the corner, ripe carrots in the picture). Its own test ran again and passes.
- Looked at: the card at 1280 × 720 and 844 × 390 (phone), and each race at the start and when won.

**Acceptance criteria**
- [x] At least two more challenges, each with three difficulties and its own picture and spoken goal. (`race.test.ts` "how hard it is", `race.e2e.ts`)
- [x] The parent sets the difficulty at `/vanem`, any of the three at once. The child's card no longer asks, and the tower race follows it too. (`parent.e2e.ts`)
- [x] The 🏆 card shows all challenges and the stars won, and they are saved with the world. (`race.e2e.ts`, `race.test.ts`)
- [x] Losing one never changes the island. (`race.test.ts` for each race, `race.e2e.ts` for the tower)
- [x] Unit tests for each: win, lose, leave in the middle. (`race.test.ts`)
- [x] A difficulty changed at `/vanem` is the one the next challenge starts with. (`parent.e2e.ts`)
- [ ] The parent and the child play each one. **For the parent:** if one feels too hard or too easy, change its numbers in `sim/challenge.ts`.

**Deviations**
- "Look at what they liked before choosing" was not possible: nothing says yet how the child liked 027. The two were chosen by the movement they train.
- The carrot race ends at a number of carrots, not at sunset, and the bridge and boat idea was left out.
