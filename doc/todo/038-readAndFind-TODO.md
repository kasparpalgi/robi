> Run with: Opus 5.6 / high
> Machine: karel

# "Loe ja leia": one reads the word, the other finds the thing

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# "Loe ja leia": one reads the word, the other finds the thing

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #33 (and of #22). The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md`. This slice:

> Multiplayer what challenges?

## Analysis

- **Release it only if the race of 032 was fun for both the parent and the child.** The order is 034 → 035 → 036 → 037 → 038.
- Depends on 035. 037 is good to have, for the words each child knows. The first game that needs two people.
- Together against the task, not against each other: nobody loses (`doc/plan/10-together.md`).
- The words, the pictures and the letters are there: `shared/writing.ts` (short words that are objects) and `ui/Reader.svelte`.

## Implementation Plan

1. A card beside the races, only when somebody else is there (`view.others`), and an invitation like the one to a race.
2. One sees a word in big capitals (KANA) and no picture, and can have it spelled out. The other sees only the island, with three to five things put on it for the game.
3. They talk to each other: in the room, or on a call of their own. The game sends no speech and no text.
4. The finder taps a thing. Right: both cheer, and the roles change. Wrong: the thing giggles, and nothing is lost. After two wrong ones, the first letter is above the right thing.
5. Six words are a round. Then a picture of the two of them with the things. The island is as it was before (like `world.race.before`).
6. For the reader, only letters they have learnt (`canWrite`). An adult gets longer words.

## Acceptance criteria

- [ ] The reader's page never has the picture of the thing, and the finder's page never has the word (e2e with two pages).
- [ ] A round of six words changes the roles each time, and afterwards the island is as it was (unit test).
- [ ] If one leaves in the middle, the other one gets a kind line and the island (e2e).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`
- [ ] the parent and the child play a round

*GitHub issue #38 — end the commit subject with* `(#38)`*.*

_From Kanban card `205e6a6c-6b3d-46be-baba-16685607c70b`, moved to the agent list._

_GitHub issue #38 — end the commit subject with `(#38)`._
