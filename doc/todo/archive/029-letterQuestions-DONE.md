> Run with: Opus 5.6 / high
> Machine: karel

# "Kus on M?": a robot asks for a letter, and the game remembers what is learnt

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# "Kus on M?": a robot asks for a letter, and the game remembers what is learnt

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/09-reading.md` (step 2, "Remembering what is learnt" and the hard limits). This slice:

> Then maybe asking what letter is this … Must remember what is already well learnt and don't waste time with that anymore.

## Analysis

- Depends on: the letter sounds in `static/voice/letter.*.ogg` having been listened to by a person (022, Results). If some are wrong, fix them first, or record the 24 sounds in the parent's voice.
- New Estonian lines need `npm run voices`.

## Implementation Plan

1. `src/lib/shared/learning.ts`: the `Learnt` record by letter and word, zod, pure functions `answer(record, right, today)` and `pick(records, today)` (one new or due letter and two that are known; never a pair that looks or sounds alike).
2. `data/learning.json` with a store like `server/store/settings.ts`, and `/api/learning` (GET, POST of one answer).
3. The question: a robot says "Kus on see täht?" and the sound. Three big letter blocks, a tap, the right one flies into the nearest build or lands as a block with its letter on. Wrong: the right one glows and sounds, and the game goes on.
4. When: at most once in 3 minutes, only while free play is quiet (no panel, race, intro, or robot talking).
5. Step 1 (`src/lib/audio/spell.ts`) uses the record in place of "three times a session": a learnt letter flashes by without its sound, and a word of learnt letters is only read whole.
6. `/vanem`: three rows (learnt, learning now, not yet) and one idea for this week.

## Acceptance criteria

- [ ] A letter that was right four times on due days is never asked on its own again (unit test on a fake calendar).
- [ ] At most 3 letters are new at once, and B/D, Õ/Ö, D/T never meet in one question (unit test).
- [ ] No question comes in a race, in the intro, or within 3 minutes of the last one (unit test).
- [ ] A wrong answer costs nothing, and ✖ closes the question (e2e).
- [ ] What is learnt is still there on a new island (e2e). With "Lugema õppimine" off nothing is asked.

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`
- [ ] the parent: the child plays 15 minutes. Did a question ever annoy them?

*GitHub issue #29 — end the commit subject with* `(#29)`*.*

_From Kanban card `65cc71b3-82e2-452a-9918-a4adf7771922`, moved to the agent list._

_GitHub issue #29 — end the commit subject with `(#29)`._

## Results

**Summary** — Kopp asks "Kus on see täht?", and the game remembers which letters are learnt.

- **The question.** Kopp says the line and then the letter's sound, and three big letters come up. A tap on Kopp says the sound again. The right letter
  flies down and lands beside the child as a block with the letter on it. The child can move it, colour it or take it away, and a tap on it says its sound.
- **A wrong answer:** the right letter glows and sounds, and the game goes on. ✖, opening a panel, or 30 seconds without an answer closes the question,
  and nothing is written down.
- **When.** At most once in 3 minutes, counted from the end of the last question, and only after 5 quiet seconds: no panel, nothing in hand, no
  robot talking, no 🎤, no race, no intro. Also not when "Robotid räägivad" is off (the sound is the question) or "Rahulik ehitamine" is on.
- **What is learnt** is in `data/learning.json`, one record for each of 23 letters. Four right answers on due days (then 1, 3 and 7 days between them)
  and a letter is never asked again. A wrong one goes one step back.
- **Words under the mouse** use the same record: a learnt letter flashes by without its sound, and a word of learnt letters is only read whole. The old
  "three times a session" is gone, so a word is spelled out every time until its letters are learnt.
- **`/vanem` › Tähed:** learnt, learning now, not yet, and one thing to do together this week.

**What a person needs to do**
1. **Listen to the letter sounds.** The card says this comes first (022), and I found no note that anyone has. Now the sound *is* the question, so a wrong
   one teaches the wrong thing. Play `static/voice/letter.*.ogg`. The likeliest to be wrong: H, J, V, and B, D, G, K, P, T. The first weeks ask mostly A, I, U, M, L, S.
2. Let the child play 15 minutes with "Lugema õppimine" on. Did a question ever annoy them? The times are at the top of `src/lib/input/letterTool.ts`.

**Files changed**
- Created: `src/lib/shared/learning.ts`, `src/lib/input/letterTool.ts`, `src/lib/sim/letters.ts`, `src/lib/server/store/learning.ts` (each with a test),
  `src/lib/server/store/json.ts` (one JSON file, now shared with the settings), `src/lib/learning-client.ts`, `src/routes/api/learning/+server.ts`,
  `src/lib/ui/LetterCard.svelte`, `src/routes/vanem/ReadingPanel.svelte`, three recordings, `doc/screenshots/029-{question,landed}.jpg`
- Modified: `audio/{spell,voice}.ts` (+ tests), `ui/{Reader,HoldToTalk,TalkButton}.svelte`, `game.svelte.ts`, `play.ts`, `session.ts`, `testHooks.ts`,
  `sim/rules.ts` (`dropLetter`), `sim/catalog/*` (the letter block), `render/parts.ts` (letters on its sides), `server/store/settings.ts`,
  `i18n/{et.ts,lines/kopp.ts}`, `routes/+page.svelte`, `/vanem`, `reading.e2e.ts`, `parent.e2e.ts`, `playwright.config.ts` (`E2E_GPU=1` works on a Mac),
  `doc/plan/{05,09}`, `CLAUDE.md`, version 0.23.0

**Verification** (tests run on `mac`; `mate` did not answer)
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 61 files, 965 tests. Lines covered in `sim/`: 99.4 %.
- [ ] `npm run test:e2e` (`E2E_GPU=1`): 64 of 66 passed, the new ones included. The two that failed also fail on the code from before this task:
  - `wish.e2e.ts` "a treehouse with a pool…" expects "Äge mõte!" but sees the next line: 3 of 3 on the old code, 3 of 3 on the new. Its cause was not looked into.
  - `building.e2e.ts` "a child builds with all 12 colours…" fails now and then: 3 of 10 on the old code, 3 of 10 on the new, side by side.
- [ ] The parent: 15 minutes with the child (above).

**Acceptance criteria**
- [x] A letter that was right four times on due days is never asked on its own again: `learning.test.ts` "is learnt after four right answers on due days…" (400 days).
- [x] At most 3 letters are new at once, and B/D, Õ/Ö, D/T never meet: `learning.test.ts` "starts no letter while three are new", "never puts letters that look or sound alike side by side".
  "New" means not yet right on two different days. A known letter that is forgotten again can make a fourth, but no new letter starts then.
- [x] No question in a race, in the intro, or within 3 minutes of the last one: `letterTool.test.ts` "never comes while …" (13 cases), "comes after three quiet minutes…".
- [x] A wrong answer costs nothing, and ✖ closes the question: `reading.e2e.ts` "a wrong letter costs nothing…".
- [x] What is learnt is still there on a new island: `reading.e2e.ts` "Kopp asks for a letter…". With "Lugema õppimine" off nothing is asked: "without the switch no letter is asked".

**Deviations**
- The letter always lands as a block beside the child. It does not fly into the nearest build: a block nobody asked for in the child's own house could annoy.
- Letters only. Words come into the record with 030, where the child writes them.
- More pairs are kept apart than asked: all of B D G K P T, and M/N, U/Ü, A/Ä, O/Õ/Ö and a few more.
- At the very beginning the child knows no letters, so the other two are the first ones of the list (A, I, U).
