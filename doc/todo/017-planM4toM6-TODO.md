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
