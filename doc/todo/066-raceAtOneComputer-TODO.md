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
