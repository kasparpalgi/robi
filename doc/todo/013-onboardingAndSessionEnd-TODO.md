> Run with: Opus 5.5 / high
> Machine: dell

# The first five minutes, avatar choice and a gentle session end

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# The first five minutes, avatar choice and a gentle session end

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `02-child-experience.md` › D and › The end of a session). This slice:

> Design the first five minutes very carefully. The child opens the game and immediately sees an attractive, welcoming world. An animated character greets him in Estonian. The character introduces only one or two controls at a time. The child is invited to build something. He can choose between a few illustrated possibilities or invent something himself. An AI character offers to help. The child sees something he created come to life. Do not start with a tutorial full of text …

## Analysis

- Depends on: 012.
- Affected files: `src/lib/sim/onboarding.ts` (+ test), `src/lib/ui/{Onboarding,AvatarPicker,SessionEnd}.svelte`, `src/lib/render/flyIn.ts`, `i18n/et.ts` (lines from 02, recorded in 009).

## Implementation Plan

1. Avatar picker before the fly-in: 6 looks × 8 colours as big tappable figures. No name.
2. `onboarding.ts`: the table in 02 as steps of `{ trigger, line, unlock, highlight }`. Each step waits for the child (or the 20-second "robot walks over" fallback). Its progress is saved in `world.onboarding`.
3. The HUD buttons appear only as their step unlocks them (`unlock`). Highlights are pulsing rings and a pointing hand, no text.
4. The camera fly-in (5 s), a waving Kopp, the 3 picture cards (maja / torn / liumägi), the Tilk watering step, the Piilu treasure step (trampoline), and the command builder with Kopp already chosen.
5. Session end: at limit − 2 min, the sunset and Kopp's line. At the limit, robots walk home, then save, then a picture of today's builds (a camera shot of each `BuildDone` and of the child's own builds), Kopp's goodbye line, and no buttons except the parent gear.
6. Parent area: "Alusta tutvustust uuesti" (restart the intro).
7. Add an empty `doc/playtests/M2.md` (the checklist is in `doc/playtests/README.md`, from 008).

## Acceptance criteria

- [ ] A fresh world plays the whole five-minute flow with taps only, introducing one control at a time (e2e that clicks through it, screenshots per step).
- [ ] A child who does nothing still moves on: Kopp walks over after 20 s (e2e with a fast clock).
- [ ] Reloading mid-onboarding resumes at the same step (e2e).
- [ ] The session end shows the sunset, saves, and shows today's builds. No countdown numbers are shown (e2e with a 1-minute session).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshots)
- [ ] M2 playtest with the child (the parent fills in `doc/playtests/M2.md`)

*GitHub issue #13 — end the commit subject with* `(#13)`*.*

_From Kanban card `55679b3c-736c-43cb-8cfa-85db288660df`, moved to the agent list._

_GitHub issue #13 — end the commit subject with `(#13)`._
