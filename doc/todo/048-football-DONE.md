> Run with: Opus 5.6 / high
> Machine: karel

# ⚽ Jalgpall: a ball, two goals

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# ⚽ Jalgpall: a ball, two goals

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends play "Soccer".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. A game on the living island or "aside" (`sim/aside.ts`)? Decide first. "Aside" is easier, but a race runs only on its runner's page, and here both must kick the **same** ball: the shared turns (`lib/shared-island.ts`) already give that, so a flat field laid over the meadow in the shared world is probably simplest.
2. The ball is part of the simulation: position and speed, rolls, bounces from walls, and is kicked by running into it. No `Math` that may differ between browsers (`hypot()`).
3. Two goals. Robots take the free places, and the weaker side gets one more robot. First to 3 goals, and then both sides cheer. No clock.
4. A card on 🏆 with a picture, and the strip at the top shows the goals as ⚽⚽⚽.

## Acceptance criteria

- [ ] A child alone plays with the robots and can score by tapping only.
- [ ] Two pages see the ball in the same place (the same hash) through a whole game.
- [ ] After it the island is as it was.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #48 — end the commit subject with* `(#48)`*.*

_From Kanban card `bfbef509-d3f1-4e44-a57f-acdceecc5857`, moved to the agent list._

_GitHub issue #48 — end the commit subject with `(#48)`._

## Results

**Summary**

⚽ **Jalgpall**, on the 🏆 card, for one or for everybody on the island.

1. A field with a low wall and two goals is laid over the island. 3-2-1, and the ball is in play. The strip at the top shows who plays on each side and the goals as ⚽⚽⚽.
2. A tap on the ball, or the big ⚽: the avatar runs there and kicks it at the other side's goal. A tap on the grass walks there, and with the keys the ball goes where one runs.
3. The robots take the free places: a child alone has Kopp in goal, against Tilk and Piilu. The side that is behind gets one more robot, but only if a person plays on it, so nobody plays against three alone.
4. The first side with three goals has won. Both sides hop for joy, 🔁 plays again, and after nine seconds the island is back.

*Decided (question 1):* the match is in the shared world, as you proposed, and the rest of the island waits meanwhile **on every page**, as in a race. So nobody can build on the field, and putting it all back is exact.
The price: when one in the family begins football, everybody on the island is in it, and only the one who began it has ✖ (as in Moosiseiklus). A guest who has been let in plays along, but cannot begin it.

**Files changed**

- Created: `src/lib/sim/match/` (`match`, `places`, `field`, `ball`, `team`, `play` and a test), `src/lib/render/match/` (`index`, `parts`, `picture`), `src/lib/input/matchTool.ts`, `src/lib/ui/MatchHud.svelte`,
  `tests/e2e/football.e2e.ts`, `tests/e2e/football-together.e2e.ts`, 6 recordings in `static/voice/`
- Modified: `src/lib/sim/{aside,commands,company,course,players,race,rules,serialize,tick,whole,world}.ts`, `src/lib/sim/quest/quest.ts`, `src/lib/shared/orders.ts`, `src/lib/server/door.ts`, `src/lib/{ahead,game.svelte,play}.ts`,
  `src/lib/input/{letterTool,raceTool,rowTool,taps}.ts`, `src/lib/render/{avatar,marks,robots,scene,thumbnails}.ts`, `src/lib/render/quest/index.ts`, `src/lib/audio/sfx.ts`, `src/lib/i18n/`,
  `src/lib/ui/{AskCard,ChallengeCard,DoorCard,FriendCard,Hand,TalkButton}.svelte`, `src/routes/+page.svelte`, tests, `CLAUDE.md`, `doc/plan/10-together.md`, `doc/plan/12-adventures.md`, `package.json` and `package-lock.json` (0.39.0)

**Verification**

- `npm run check`: 0 errors. `npm run test:coverage`: 1280 passed, 99.5 % of the lines in `src/lib/sim/`.
- `npm run test:e2e` on Karel with the graphics card (`E2E_GPU=1`, a fresh production build; the mac and the MateBook did not answer): 96 of 96 passed, in 12.4 minutes.
  After that `match.ts` was split in two (a pure move): the unit tests and the 3 football browser tests ran again and passed.
- `npm run voices`: 6 new recordings, 0 failed.
- Measured in the simulation, 30 matches each, a child alone who only taps the ball: with one second between two taps it wins 26 of 30, in about a minute. With three seconds 17 of 30, in a minute and a half.
- Looked at in pictures (`test-results/football/`): the card, the start, a goal, the end, two players, and a phone (844 × 390). Changed after that: the ball stays in the net, on a phone ⚽ is not over the field, and ✖ of the 🏆 card is on the screen there again (one more card had pushed it off).
- Not tried: the child itself, a real tablet, and two computers in two homes.

**Acceptance criteria**

- [x] A child alone plays with the robots and can score by tapping only: `football.e2e.ts` › "a child alone scores with taps on the ball only…" (mouse clicks on the ball in the browser), and `match.test.ts` › "a child who only taps wins most matches…".
- [x] Two pages see the ball in the same place (the same hash) through a whole game: `match.test.ts` › "every page has the same ball through a whole match…" (`hashWhole` every 100 ticks, also for a page that comes in the middle),
  `shared-island.test.ts` › "football: one ball…" (three pages through the real server code, one a guest), and `football-together.e2e.ts` (two browsers, the ball compared at every tick both drew).
- [x] After it the island is as it was: `match.test.ts` › "leaves the island exactly as it was…" (the same `hashWorld` before, during, and after, on three islands), and both e2e files compare the blocks.

**Deviations**

- "The weaker side gets one more robot" is by the goals: whoever is behind gets it at the next kick-off. When the robots' own side is behind, it gets none.
- On a shared island the own avatar is not drawn ahead of the server in a match (it is elsewhere): it answers about 0.2 seconds later, but the foot is where the ball is hit.
