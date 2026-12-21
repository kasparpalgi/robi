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

## Results

**Summary** — A child can direct the robots with taps only: [robot] + [job] + [thing], the sentence read aloud, ✔.

- **Builder** (`ui/CommandBuilder.svelte`, words in `sim/robots/menu.ts`): opens from a robot's face (top left) or from a tap on the
  robot in the world. Cards have pictures drawn from the 3D models and say their name. The last card says the whole sentence.
  A tap on a word above goes back to that step.
- **See-through build** (`render/preview.ts`, `input/orderTool.ts`): stands in front of the avatar, and the camera moves to it. A tap
  moves it, 🔄 turns it, ✔ builds, ✖ leaves. It is red where it does not fit, and ✔ then only says so. Builds can now be
  turned (`rot` in the build's arguments). When a build is far away, the avatar walks over to watch.
- **💡** (`ui/IdeaCards.svelte`): the three most useful ideas. A tap fills the builder at the right place (the fence goes round the
  coop, the bridge from shore to shore), or puts the object in the child's hand.
- **Small jobs that now do something:** "Too" brings three blocks to the avatar, "Istuta" also plants a tree or a new, sown carrot bed,
  "Tule siia" brings the robot. With nothing to water or harvest, Tilk says why.

**Files changed**
- Created: `src/lib/sim/robots/menu.ts`, `src/lib/input/orderTool.ts`, `src/lib/render/preview.ts`,
  `src/lib/ui/{CommandBuilder,RobotBar,IdeaCards,PreviewControls,PictureCard}.svelte`, `src/lib/ui/pictures.ts`,
  `src/lib/sim/robots/menu.test.ts`, `src/lib/ui/CommandBuilder.test.ts`, `tests/e2e/{builder.e2e,order}.ts`,
  `doc/screenshots/012-builder.png`, `doc/todo/020-robotsHelpJob.md` (Backlog).
- Modified: `sim/blueprints/index.ts`, `sim/robots/{capabilities,validate,site,jobs,buildJob,ideas}.ts`, `sim/{path,rules}.ts`,
  `render/{scene,picking,camera,thumbnails,robots,objects}.ts`, `game.svelte.ts`, `Hud.svelte`, `SaveIcon.svelte`, `+page.svelte`,
  tests, `CLAUDE.md`, `doc/plan/04-ai-agents.md`.
- Deleted: `ui/DebugPanel.svelte` (`?debug`), which was there only until this builder.

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 691 passed, 99.3 % of lines in `src/lib/sim/` covered.
- [x] `npm run test:e2e` (`E2E_GPU=1`, Chromium): 39 of 39 in one run.

**Acceptance criteria**
- [x] With taps only, a child can make Kopp build a treehouse at a chosen spot: "with taps only…" in `builder.e2e.ts`,
  `doc/screenshots/012-builder.png`.
- [x] The job step shows only the jobs that robot can do: `CommandBuilder.test.ts`, `menu.test.ts`.
- [x] ✋ stops a running build, and ↶ removes it in one step: "✋ stops a running build…" in `builder.e2e.ts`.
- [x] 💡 shows 3 ideas that fit the world, and one tap starts the matching command: "💡 shows 3 ideas…" in `builder.e2e.ts`.
  The tap fills the builder (step 5 of the plan); ✔ then starts it.

**Deviations**
- "Aita" is not on offer: the robots have no `help` job yet, and a card that does nothing would disappoint. Filed as 020.
- Older bugs found and fixed: a tap to walk while the avatar was in the air was ignored (`landing` in `sim/path.ts`), and Kopp had no
  words when it carried blocks (`kopp.carrying` does not exist).
