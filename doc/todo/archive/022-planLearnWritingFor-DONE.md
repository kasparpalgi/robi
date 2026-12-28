> Run with: Opus 5.6 / high
> Machine: dell

# Plan "learn writing for some partipicants" and "multiplayer

## Original Requirement

[NEVER REMOVE]

First all texts bigger and only capital letters when from settings "learn reading" is on and secondly when mouseover text then read it out but maybe even letter by letter going text's letter bigger and reading out letter by letter as letter go bigger before reading out the whole text. Then maybe asking twhat letter is this and later maybe as progressing asking to type letter in. Later words. Must remember what is already well learnt and don't waste time with that anymore. Think and search what are top successful learn to read apps do but think it is little learning and more fun fun fun and learning AI agents, too.

Multiplayer what challenges?

_From Kanban card `b565ce74-22cb-4904-ab9e-42b6c4742c7d`, moved to the agent list._

_GitHub issue #22 — end the commit subject with `(#22)`._

## Results

**Summary** — The plan is written, the first step of learning to read is built, and the rest is five Backlog cards.

- **Built: "Lugema õppimine" at `/vanem`** (off until you turn it on). All of the child's texts are big capitals. When the mouse rests on a
  button, its word appears, each letter grows while its sound is heard, and then the whole word is read. After three times in one
  session a word is only read whole. A tap works as before. Words over 10 letters and sentences are read whole at once.
- **Letters say their sound, not their name** (M is "mmm", not "emm"), as Estonian teachers do it. The speech service only knows the names, so
  the 24 sounds are cut out of syllables.
- **Plan for reading and writing:** `doc/plan/09-reading.md`. What the successful apps do and what was measured, four steps, how the game remembers
  what is learnt (a learnt letter is never asked again on its own), and limits that keep it a game: one question in 3 minutes at most.
  Learning to work with AI agents is step 4: rows of orders, and a robot whose mistakes the child corrects.
- **Plan for playing together:** `doc/plan/10-together.md`. Both meanings of "what challenges": five games for two, and nine things that are hard
  about building it. Family only.

| Card (Backlog) | What |
| --- | --- |
| `029-letterQuestions.md` | "Kus on see täht?", and the memory of what is learnt |
| `030-writeWords.md` | type the missing letter, then words. The word TORN gets a tower built |
| `031-robotSchool.md` | rows of orders, and a robot that reads wrong |
| `032-raceTwoPeople.md` | the three races, a person against a person, at one computer |
| `033-sharedIsland.md` | one island on two computers. Large: it gets split again |

**What a person needs to do**
1. **Listen to the letters once.** I found the places to cut by measuring, and nobody has heard the result. Turn the switch on and rest the mouse on some
   words, or play `static/voice/letter.*.ogg`. The likeliest to be wrong: H, J, V, and B, D, G, K, P, T. If they are, your own voice is better.
2. Suggested order of the cards: 029 → 030, and 032 whenever you want to try playing together. 033 only if 032 was fun.

**Found on the way, not fixed:** the game open in two browsers on the same world saves over itself, and the last save wins. It is step 1 of 033.

**Files changed**
- Created: `doc/plan/09-reading.md`, `doc/plan/10-together.md`, the five cards, `src/lib/i18n/letters.ts`, `src/lib/audio/spell.ts` (+ test),
  `src/lib/ui/Reader.svelte`, `tests/e2e/reading.e2e.ts`, 24 recordings `static/voice/letter.*.ogg`, `doc/screenshots/022-reading.jpg`
- Modified: the setting on its way to the game (`shared/settings.ts`, `/api/play`, `/vanem`, `play-clock.ts`, `session.ts`, `game.svelte.ts`), text sizes and
  `data-read` in the panels (`ui/*.svelte`, `+page.svelte`), the recording script (`scripts/gen-voices.ts`, `server/speech/tts.ts`, `audio/voices.ts`,
  `i18n/bank.ts`, `tests/voices.test.ts`), `parent.e2e.ts`, `race.e2e.ts`, `doc/plan/{README,01,05,06,07}`, `CLAUDE.md`, version 0.22.0

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 57 files, 923 tests. Lines covered in `sim/`: 99.4 %.
- [x] `npm run test:e2e` (`E2E_GPU=1`, on tservo): 62 of 63 passed, the new ones included. The one that failed (`race.e2e.ts`, "🏆 shows every race…")
  fails on the code before this task too (6 of 6): it waited 5 seconds for a line to end that takes 5.5. It waits 10 now, and passes.
  After the last change to the look of the word, the reading and race tests were run again (9 passed), not the other 54.
- [ ] The letter sounds, by ear: a person's step (above). Measured only: M, N, L hum, S and Ž hiss, R has 2–3 taps.

**Deviations**
- The card is a planning task. Only the first step was built, because it needs no decision and the child can try it now.
- "Mouseover" needs a mouse. On a touch screen the capitals work, and a tap reads the whole word as before.
- The word is spelled in a bubble beside the button, not in the button itself: so it also works for buttons that have only a picture.
- The robots' speech bubbles are in big capitals, but are not lit up word by word.
