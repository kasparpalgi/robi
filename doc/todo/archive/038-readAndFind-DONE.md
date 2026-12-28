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

## Results

**Summary** — "Loe ja leia", the first game that needs two people. It is on the 🏆 card while somebody else is there, also for a guest, and is asked for like a race. Version 0.31.0.

- **Six words, by turns.** One sees the word in big capitals, and 🔊 spells it out. The other sees 3–5 things on their island, and taps one. Right: both cheer, and the roles change. Wrong: a giggle, and after two
  the first letter is over the right thing (no other thing there begins with it). At the end: a picture of the two with the six things, and 🔁.
- **The server deals and judges** (`server/find.ts`): the word goes only to the one who reads, and the things only to the one who finds.
- **Played beside the island**, as a race is (`sim/aside.ts`, taken out of `race.ts`): the island waits, and is put back as it was.
- **Words** (`shared/find.ts`): a child who learns to read gets words of up to 6 letters, with only letters it has found twice. Somebody without a profile, or a guest, gets longer ones.

**Files changed**

- Created: `shared/find.ts`, `server/find.ts`, `sim/{aside,find}.ts`, `input/findTool.ts`, `render/findPicture.ts`, `ui/FindHud.svelte` (all in `src/lib/`), three test files beside them, `tests/e2e/find.e2e.ts`, 8 recordings in `static/voice/`
- Modified: `server/together.ts`, `shared/together.ts`, `shared-island.ts`, `ahead.ts`, `play.ts`, `game.svelte.ts`, `input/{raceTool,taps,letterTool,rowTool}.ts`, `render/thumbnails.ts`, `audio/sfx.ts`, `i18n/`,
  `sim/{commands,race,rules,serialize,tick,treasure,whole,world}.ts`, `ui/{AskCard,ChallengeCard,FriendCard,TalkButton}.svelte`, `routes/+page.svelte`, `playwright.config.ts`, `CLAUDE.md`, `doc/plan/10-together.md`

**Verification** (on `mac`; `mate` was unreachable)

- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 1148 of 1148 passed, and the coverage limit for `sim/` is met.
- [ ] `E2E_GPU=1 npm run test:e2e`: 80 of 82 passed. The two that did not are both in #39: `wish` (the treehouse) failed at the bubble "Äge mõte!", and `intro` (the first five minutes) hung on the way to the chest, and
  was interrupted after 11 minutes. `intro` then hung in 2 of 3 more runs, so it was compared with the commit before this one, 9 runs each on the same Mac: 2 of 9 failed there, and 1 of 9 here.
- [ ] The parent and the child play a round: **not done**, it needs the two of you.

**Acceptance criteria**

- [x] The reader's page never has the picture, and the finder's never the word — `find.e2e.ts` "one reads and the other finds, by turns, and the island is as it was" (two pages, each of the six words), and
  `findTool.test.ts` "neither page hears what the other one has to tell" (the messages).
- [x] Six words change the roles each time, and the island is as it was — `findTool.test.ts` "of six words changes the roles each time, and afterwards the island is as it was".
- [x] If one leaves in the middle, the other gets a kind line and the island — `find.e2e.ts` "when a guest goes in the middle, the child has a kind line and the island".

**Deviations**

- **"Release it only if the race of 032 was fun"**: the card on the agent list was taken as the word to build it. It is not released: the game on Karel is not updated.
- The rule for the reader is not `canWrite` (all 23 letters), but only words made of letters the child has found twice. So it can begin weeks earlier. With fewer than three such words Kopp says "Enne õpime veel mõned tähed selgeks!".
- A child whose reading is off in the settings gets the short words with any letter: the game can't know whether they read.
- The final picture is drawn for the card, not taken on the island, so nothing there is in the way.
- What is still in a treasure chest (rocket, balloon, trampoline) is never among the things.
- An invitation reaches every page on the server, so the e2e tests with two computers now run one by one (project `two`).
