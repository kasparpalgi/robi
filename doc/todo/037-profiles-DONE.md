> Run with: Opus 5.6 / high
> Machine: dell

# Who is playing: a profile with a face and a colour

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / high

# Who is playing: a profile with a face and a colour

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #33 (and of #22). The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md`. This slice:

> Multiplayer what challenges?

## Analysis

- **Release it only if the race of 032 was fun for both the parent and the child.** The order is 034 → 035 → 036 → 037 → 038.
- Depends on 034. Better before two children play than after: the time limit and what is learnt are for one child today.
- One child's things today: `data/learning.json`, and in `data/settings.json` `session`, `usage`, `reading` and `raceLevel`. In the world: `challenge` (stars and losses).

## Implementation Plan

1. `data/profiles.json`: an id, a look and a colour, and that child's `session`, `usage`, `reading`, `raceLevel` and `challenge`. No name and no age. `learning.json` gets a level by profile.
2. The first profile is made from what is there now, so the child notices nothing.
3. With two or more profiles the game begins with their faces, and one tap chooses. With one there is no such screen.
4. `/vanem`: add a profile, and the settings of each. What the parent sets for all stays as it is (voice, AI, quality).
5. The time limit counts for each one. When one's time is up they see the sunset and leave, and the other plays on. The island sleeps when the last one leaves.

## Acceptance criteria

- [ ] The time, the letters and the stars of today belong to the first profile after the update (unit test on old files).
- [ ] What one child plays or learns doesn't change the other one's (unit test).
- [ ] With one profile the game starts as before. With two, one tap on a face starts it (e2e).
- [ ] When one's time ends on one computer, the other computer plays on (e2e with two pages).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #37 — end the commit subject with* `(#37)`*.*

_From Kanban card `d8ddaeb4-2085-4fe5-88c4-dfe499c255dc`, moved to the agent list._

_GitHub issue #37 — end the commit subject with `(#37)`._

## Results

**Summary** — each child has a profile of their own: a face and a colour, with their time limit, letters, reading, race level and stars.

- **`data/profiles.json`** (`shared/profile.ts`, `store/profiles.ts`). When the server starts without one, it makes the first profile from the old `settings.json`
  and island. An old `learning.json` belongs to that profile.
- **Choosing** (`ui/WhoPlays.svelte`): with two or more profiles the game begins with the faces, and one tap starts it as that avatar. One whose time is up for today
  sleeps 🌙, and the other can still be chosen. With one profile nothing is asked.
- **`/vanem` → Mängijad** (`ChildPanel.svelte`): add a player, change the face, remove one, and each one's settings. Voice, AI, calm building and graphics are for everybody.
- **Time**: every page counts its own child's. The one who is done sees the sunset and leaves, and the other plays on and saves the island.
- **Stars** moved from the island to the profile, so the command `raced` is gone. Version 0.30.0.

**Files changed**

- Created: `src/lib/shared/profile.ts`, `src/lib/server/store/profiles.ts` and its test, `src/lib/ui/WhoPlays.svelte`, `src/routes/vanem/ChildPanel.svelte`
- Modified: `session.ts`, `play-clock.ts`, `play.ts`, `open-island.ts`, `shared-island.ts`, `learning-client.ts`, `input/raceTool.ts`, `hooks.server.ts`, `api/play`, `api/learning`,
  `routes/vanem/`, `routes/+page.svelte`, `store/` (json, learning, settings), `shared/` (settings, save, orders), `sim/` (challenge, race, rules, serialize, whole, world),
  `ui/AvatarPicker.svelte`, `ui/pictures.ts`, the tests, `CLAUDE.md`, `doc/plan/` 05, 08, 09, 10

**Verification** (browser tests on `mac`; `mate` was unreachable)

- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 1125 of 1125 passed. Coverage of `sim/`: 99.5 % lines.
- `E2E_GPU=1 npx playwright test`, all 80: 70 passed, 3 failed, 7 did not run. Two failures were mistakes in the tests (`parent`, `reading`). After fixing them, `parent`, `reading` and `together`
  were run again: 24 of 24 passed, the 7 among them. The third is `wish.e2e.ts` "a treehouse with a pool and three slides", which is already filed as #39.
- The built server was started on old-format files: the time and the letters were the first profile's.

**Acceptance criteria**

- [x] The time, the letters and the stars of today belong to the first profile — `profiles.test.ts` "has the time, the letters and the stars of the child who has played until now".
- [x] What one child plays or learns doesn't change the other one's — `profiles.test.ts` "what one plays, wins or learns does not change the other one’s".
- [x] With one profile as before, with two one tap on a face — `parent.e2e.ts` "with two children the game begins with their faces, and one tap starts it".
- [x] When one's time ends, the other plays on — `parent.e2e.ts` "when the time of one child is up, the other one plays on" (two pages).

**Deviations**

- Removing a profile and changing its face were not in the plan. Without them a mistaken tap on "Lisa mängija" would stay for good.
- Two profiles can't have the same face and colour.
- The stars come from the island the game opens. Stars won on another old island are not added.
- On one shared computer, the page has to be opened again after the good-night pictures before the next child can choose a face.
- With one profile, whoever joins from a second computer has no time limit, letters or stars, as before.
- The plan's "only if the race of 032 was fun" is a person's call; the card was moved to the agent list, so it was built.
