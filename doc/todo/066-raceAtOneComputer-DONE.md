> Run with: Opus 5.6 / high
> Machine: karel

# 🏁 The races for two at one computer

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏁 The races for two at one computer

Follow-up of #65, which put a second player on the child's computer (👥, `src/lib/pair.ts`).

## Original Requirement

\[NEVER REMOVE\]

From #65 "Adult": "Make adult always left keys and kid arrow keys. Also xbox controller if possible for kid or even both possible?"

## What is there

- 👥 or A on a second controller brings the grown-up (`p1b`, `mateOf(me)` in `sim/players.ts`). WASD or the second controller steers them: `act(world, cmd, done, true)`.
- Football, tag, the jam adventure, cars and the second island take the second player already, because they are for everybody on the island.
- A race (`sim/race.ts`) has two lanes, but only `race.by` runs. The other lane has a robot, or a friend whose place comes over the network (`friendAt`, `race.friend`). Meanwhile the grown-up stands still, and their keys do nothing (reason `racing`).

## To do

1. `Side.who: 'mate'`, and the player's id in the race. `inRace` lets that player give `walkTo` and `steer`. `tickRace`, `keepInLane` and the race part of `tick()` do for lane 1 what they do for lane 0 (`game.pace`, `game.slide` and `spins` take a lane already, but `walk()` in `tick.ts` always asks for lane 0).
2. No stars for a race against the grown-up (`learn` only against robots). The one who has it easier: `goal`, as against a friend (`ease` in `raceTool.ts`).
3. Drawing: `runner()` in `render/sea/index.ts` and `render/rally/index.ts`, and `who` in `render/avatar.ts`, know only 'child', a robot and 'friend'.
4. The camera of the boats and the rally (`render/sea/ride.ts`) rides behind lane 0. For two it has to show both, also when one is far behind.
5. The 🏆 card: against the robot, the friend on another computer, or the one beside me (`view.rival`).
6. On a shared island a race is only on the page of the one who runs: `was` in `shared-island.ts` has to keep the second player too.

## Acceptance criteria

- [ ] All five races can be run by two at one computer, with keys and with controllers
- [ ] The rally and the boats show both runners from the start to the end
- [ ] The island and the stars are as they were after it

*GitHub issue #66 — end the commit subject with* `(#66)`*.*

_From Kanban card `b24db465-78d3-42d2-b10b-848aea2cbffa`, moved to the agent list._

_GitHub issue #66 — end the commit subject with `(#66)`._

## Results

**Summary** — All five races can now be run by two at one computer, child against grown-up.

- **Starting one:** while two play (👥), the 🏆 card has 👥 beside 🤖, and it is chosen already. The stars on the card say how hard this race is for both. 🤖 is still there for a race against the robot.
- **Running:** the child has the left lane, with the arrow keys or the first controller. The grown-up has the right lane, with WASD or the second controller (Q or A honks 📯 in the rally).
- **Boats and the rally:** one picture shows both from the countdown to the end. The camera steps back when one is far behind. It does not turn round on the way home, because then the keys of one of them would turn too: to drive home, one presses ↓ or S.
- **At the end:** 🏆 with the winner's figure, whoever won, and the robot praises both. No stars are won or lost, and no best run is kept. Who loses twice in a row needs one less the next time.
- **The rally:** the grown-up has the same kind of car as the child, in another colour.
- **Fixed on the way:** on an island shared with other computers, a key that the grown-up held when a race began went on walking them on the other computers. And a tap in the first moment of the tower race made the avatar hop after the race.

**Files changed** — created `src/lib/input/handicap.ts`, `src/lib/input/handicap.test.ts`, `src/lib/sim/races/pair.test.ts`, `src/lib/render/sea/ride.test.ts`; modified in `src/lib/sim/`: `race.ts`, `races/types.ts`,
`races/boat.ts`, `races/chest.ts`, `races/rally.ts`, `rules.ts`, `tick.ts`, `world.ts`; in `src/lib/render/`: `sea/ride.ts`, `sea/index.ts`, `rally/index.ts`, `rally/ghost.ts`, `avatar.ts`, `stands.ts`, `scene.ts`;
`src/lib/input/raceTool.ts`, `pair.ts`, `shared-island.ts`, `game.svelte.ts`, `ui/ChallengeCard.svelte`, `ui/RaceHud.svelte`, `ui/Stars.svelte`, tests, `tests/e2e/pair.e2e.ts`, `CLAUDE.md`, `doc/plan/10-together.md`,
`package.json` (0.51.0).

**Verification**
- `npm run check`: 0 errors. `npm test`: 1597 of 1597 passed.
- The whole browser suite, in two halves on the Mac: 122 of 122 passed. (The MateBook went off the network in the middle, so the Mac ran its half too. A copy of the code is left there in `~/robi-066`, to be deleted.)
- Looked at in screenshots: all five races, the rally with one car at each end, and its end.
- **Not tested:** a real Xbox controller (the tests use made-up ones with the browser's standard layout), and how fast it draws on Karel's own graphics card.

**Acceptance criteria**
- [x] All five races can be run by two at one computer, with keys and with controllers — `pair.e2e.ts`, one test for each race: WASD and a controller at once, then arrow keys and the second controller. `races/pair.test.ts` wins each race in each lane.
- [x] The rally and the boats show both runners from the start to the end — `render/sea/ride.test.ts` drives whole races with the real camera, one alone or both, on three shapes of screen: both are always in the picture, from one second after
  the start of the countdown. At the end the camera takes a few seconds to go round to the other side, and that move is not checked. `pair.e2e.ts` checks a whole rally in the browser.
- [x] The island and the stars are as they were after it — `races/pair.test.ts` (save, stars, garage, and where the second one stands), `pair.e2e.ts`, and `shared-island.test.ts` for an island shared with another computer.

**Deviations** — The easier goal goes to whoever loses twice in a row, not only to the child.
