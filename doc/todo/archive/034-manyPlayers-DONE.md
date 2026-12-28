> Run with: Opus 5.6 / high
> Machine: karel

# Many players: `players` in place of `player`, with nothing new to see

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# Many players: `players` in place of `player`, with nothing new to see

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #33 (and of #22). The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md`. This slice:

> Multiplayer what challenges?

## Analysis

- **Release it only if the race of 032 was fun for both the parent and the child.** The order is 034 → 035 → 036 → 037 → 038.
- Depends on nothing. The biggest and dullest part, so it is alone and changes nothing for the child.
- `world.player` is used in 22 files outside the tests (`grep -rl '\.player\b' src/lib`), 15 of them in `sim/`.
- It is the first change that breaks old saves, so `SAVE_VERSION` becomes 2 and `migrations[1]` in `shared/save.ts` gets its first entry.

## Implementation Plan

1. `World.players: Map<string, Player>`. The player's id is a short word that is saved (`p1`), not the random id of the page.
2. A command says who gives it: `apply(world, cmd, group, by)`. `walkTo`, `steer`, `chooseAvatar`, `tapObject` and the races move the player `by`.
3. `sim/` asks for the right one: the *nearest* player where a robot looks for the child (`robots/lead.ts`, `robots/jobs.ts`, `spots.ts`), *every* player where a place must be free (`rules.ts`, `robots/site.ts`, `input/build.ts`), and the one who does the step in `onboarding.ts`.
4. The page knows its own id (`me`). `render/avatar.ts` draws one avatar for each player, and the camera follows `me`.
5. The save: version 2 with `players`, and the migration makes `player` the player `p1`.

## Acceptance criteria

- [ ] A version 1 save loads, and the child stands where they stood, in the same look (unit test on a real old save).
- [ ] Two players in one world walk, ride and block a cell each on their own (unit test).
- [ ] The e2e tests pass with no change other than `player` → `players`.

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #34 — end the commit subject with* `(#34)`*.*

_From Kanban card `8e83b8ff-bca7-41b6-b91e-2d6f60d6cd26`, moved to the agent list._

_GitHub issue #34 — end the commit subject with `(#34)`._

## Results

**Summary** — The world has `players` by id instead of one `player`, and every command says who gives it: `apply(world, cmd, group, by)`.
Nothing looks or works differently for the child. Each page still plays `p1` on its own copy of the island; `035` puts two players on the same one.

- **Who a rule is about** (`sim/players.ts`): the one who gave the command (walking, steering, taps and rides, the avatar, races, "tule siia"),
  the nearest one (Piilu leading to a treasure), or everybody (places where something lands, is planted or is built).
- **Page** (`lib/me.ts`): `me`, `myPlayer(world)` and `act(world, cmd)`. `render/avatar.ts` draws an avatar for each player, and the camera follows `me`.
- **Save**: version 2 with `players: [{ id, pos, avatar }]`. `migrations[1]` makes `player` the player `p1`.
- **Race**: `race.by` is the runner. The other players wait, and only the runner's commands work (and bedtime).

**Files changed**

- Created: `src/lib/sim/players.ts`, `src/lib/sim/players.test.ts`, `src/lib/me.ts`.
- Modified: `shared/save.ts`; in `sim/`: `world`, `commands`, `rules`, `tick`, `serialize`, `race`, `races/chest`, `course`, `spots`, `onboarding`, `island`, `testing`,
  `catalog/actions`, `robots/{jobs,lead,menu,planToJobs,row,site}`; in `render/`: `avatar`, `scene`, `marks`, `racePicture`; `input/*Tool.ts`, `input/build.ts`,
  `input/taps.ts`, `play.ts`, `session.ts`, `testHooks.ts`; the tests that read `world.player`; `CLAUDE.md`, `doc/plan/05` and `10`, version 0.27.0.

**Verification**

- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test` with coverage: 69 files, 1086 tests, 99.4 % of lines (on `mate`; karel's own Node 22 is too old for the save code).
- [x] `npm run test:e2e` with `E2E_GPU=1`: 76 of 76, 43 on the Mac and 33 on `mate`.
- [x] A second player put into a running game by hand: both avatars are drawn, each with its own look, and the camera stays on `p1` (screenshot, not kept).

**Acceptance criteria**

- [x] A version 1 save loads, and the child stands where they stood, in the same look: `serialize.test.ts` › "loads a v1 file: its player becomes the first of the
  players", on `tests/fixtures/world-v1.json`. The two real saves in `data/worlds/` on karel (the island and yesterday's snapshot) also went through the migration
  with the same place, look, blocks and objects. They were only read.
- [x] Two players in one world walk, ride and block a cell each on their own: `players.test.ts`, 8 tests.
- [x] The e2e tests pass with no change other than `player` → `players`: `world.player` became `world.players.get('p1')!` and the type in `robi.d.ts` followed. Nothing else.

**Deviations**

- The plan listed `rules.ts` and `input/build.ts` under "every player where a place must be free". They have no such check: a block may be placed where the avatar
  stands, and it climbs out, and `build.ts` measures how far the child reaches. Both are about the one who gives the command. The checks for a free place are in
  `spots.ts`, `robots/site.ts`, `robots/planToJobs.ts` and `robots/jobs.ts`.
- "The one who does the step" in `onboarding.ts` is always `p1`: another player who picks an avatar does not end the child's first step.
- **For `035`:** there is no command yet to join or leave. When there is one, `render/avatar.ts` has to take away the avatar of a player who left, and `endRace` has to
  allow for a runner who is gone. The race camera and the 🏆 screen show any race in the world, so also one that another player runs.
- A game that is open during the update keeps working: the server turns its version 1 saves into version 2. Going back to 0.26 would not read a version 2 save.
