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
