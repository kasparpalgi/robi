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
