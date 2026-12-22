> Run with: Opus 5.5 / high
> Machine: karel

# Re-plan M4–M6 from the MVP playtests: inventing, adventures, living island

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# Re-plan M4–M6 from the MVP playtests: inventing, adventures, living island

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `07-roadmap.md` and the playtest notes in `doc/playtests/`). This slice:

> Build a system where the child can request new objects, characters, buildings and simple game mechanics. … "Ma tahan, et kõik loomad oskaksid lennata." … Introduce an AI creation assistant with visual previews, confirmation and undo. … Adventure mode: generate small adventures based on the child's creations. Discover hidden locations and treasures. … Allow the child to invent their own missions. … Build vehicles, machines and robots. … Day/night cycle, weather and ambient sounds where appropriate.

This is a planning task: write the next follow-up files, and build nothing.

## Analysis

- Depends on: 015, and at least the M3 playtest in `doc/playtests/M3.md`.
- What M4–M6 contain is in `doc/plan/07-roadmap.md` › F. The ideas so far: **M4** Vidin and the creation assistant (new `ObjectDef`s from parts plus a fixed behaviour catalogue: floats, flies, spins, glows, ridable, wheels, bounces, sound), world rules (animals fly, low gravity, always day); **M5** adventures from templates over the child's own builds, the cave, a second island by boat, missions the child invents for the robots; **M6** weather, more animals, ridable machines, ambient sounds.

## Implementation Plan

1. Read the playtest notes. List what the child tried that didn't work, where he got stuck, and what he loved.
2. Re-rank M4–M6 by that list. Drop or move what he didn't care about.
3. Update `doc/plan/07-roadmap.md`, and write each slice of the next milestone as a suffixless follow-up file (one session each).

## Acceptance criteria

- [ ] `doc/plan/07-roadmap.md` has a dated section explaining the new order, each change citing a playtest note.
- [ ] The next milestone is split into suffixless follow-up files, each with acceptance criteria.

## Verification

- [ ] the parent reviews the new Backlog cards

*GitHub issue #17 — end the commit subject with* `(#17)`*.*

_From Kanban card `0757d869-3848-4d76-ba09-7388bed6b36e`, moved to the agent list._

_GitHub issue #17 — end the commit subject with `(#17)`._

## Results

**Summary** — Blocked on the M3 playtest. This task re-ranks M4–M6 from the playtest notes, and there are none:
`doc/playtests/M1.md`, `M2.md` and `M3.md` are blank, here and on the MateBook. The MateBook's `data/` shows about
22 minutes of play on 22 Dec (the intro, then a path, a tower, a house and a bridge with Kopp, carrots and flowers with Tilk,
and the trampoline with Piilu). It also shows **0 AI calls**, so the child has not tried a free wish yet. A wish is what M4
(inventing) builds on. Cards written now would be guesses, and the roadmap's risk 8 says not to build on guesses.

What I could do without the notes:
- `doc/plan/07-roadmap.md` has a dated section (22 Dec 2026) with what is known, where each fact comes from, and a
  **provisional** order: M5 adventures and missions first (the parent asked for goals in #26, and the races give their shape),
  then M4 inventing once a wish has been tried, then M6. 022 (writing, multiplayer) can run beside them.
- `doc/playtests/M3.md` has five more questions, one for each choice the re-plan has to make.

**What is needed from you:**
1. Let the child play 15 minutes with the AI on, including at least one free wish (🎤, or typed at `/vanem`), and one 🏆 race.
2. Fill in `doc/playtests/M3.md` on the MateBook and commit it, or paste the answers in a comment on this card.
3. Move this card back to the agent list. The next run writes the Backlog cards for the next milestone.

**Files changed** — modified `doc/plan/07-roadmap.md`, `doc/playtests/M3.md`; this file renamed to `-BLOCKED.md`.
No code was changed and the version was not bumped, since this is a planning task.

**Verification** — docs only, so there are no tests to run. The diff was read through.

**Acceptance criteria**
- [ ] `07-roadmap.md` has a dated section explaining the new order, each change citing a playtest note: the dated section is
  there, but its sources are the parent's notes (#26), the races (027, 028) and the MateBook's save. There is no playtest note
  to cite yet.
- [ ] The next milestone is split into suffixless follow-up files: not done, because it waits for `M3.md`.

**Deviations** — No follow-up files were written. The roadmap's order is marked provisional.
