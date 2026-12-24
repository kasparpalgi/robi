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
