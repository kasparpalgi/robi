> Run with: Sonnet 5.5 / high

# Visual command builder: [robot] + [job] + [thing], preview, ✔ ✖, stop and undo, 💡 ideas

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `02-child-experience.md` › The visual command builder). This slice:

> Include a visual command builder. Example: [Builder Bob] + [Build] + [Treehouse] … Select an AI
> character and give it a task. … Choose from illustrated suggestions when he doesn't know what to do.
> … The child should also be able to stop, undo or modify AI actions.

## Analysis

- Depends on: 010, 011.
- Affected files: `src/lib/ui/{CommandBuilder,RobotBar,IdeaCards,PreviewControls}.svelte`, `src/lib/render/preview.ts`.

## Implementation Plan

1. The robot faces at the top-left open the builder with that robot chosen. Three steps of large cards: robot → only
   that robot's jobs → only the things that fit the job. Each card speaks its name (009).
2. The sentence is read back ("Kopp ehitab puumaja."), then a big ✔.
3. A see-through preview of the blueprint at the suggested spot (in front of the avatar). Tap moves it, the turn button rotates it,
   ✔ builds, ✖ cancels. A red tint where it doesn't fit.
4. The job goes to the robot (`assignTask`). It walks over, the others help (010). ✋ and ↶ are always visible while robots work.
5. 💡: 3 idea cards from `ideas()` (011). Tapping one fills the builder.
6. Tapping a robot in the world opens the same builder.

## Acceptance criteria

- [ ] With taps only, a child can make Kopp build a treehouse at a chosen spot (e2e, screenshots of each step).
- [ ] The job step shows only the jobs that robot can do (Kopp has no "istuta") (component test).
- [ ] ✋ stops a running build, and ↶ removes it in one step (e2e).
- [ ] 💡 shows 3 ideas that fit the world, and one tap starts the matching command (e2e).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshots)

_GitHub issue #12 — end the commit subject with `(#12)`._
