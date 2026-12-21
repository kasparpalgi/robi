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

## Results

**Summary** — A new world now opens with the first five minutes from `doc/plan/02-child-experience.md` › D, and a
session now ends with a sunset, the robots going home and pictures of what was built that day.

- **Avatar picker** (`ui/AvatarPicker.svelte`): 8 colour dots and 6 big 3D figures drawn in the chosen colour
  (`renderAvatars()` in `render/thumbnails.ts`). One tap on a figure is the choice. There is no name and no text.
- **The intro** (`sim/onboarding.ts`, pure TypeScript, saved as `world.intro`): a table of 10 steps, each shaped
  `{ who, lines, unlock, marks, cards, start, done, end }`. The steps are avatar → fly-in and Kopp waving 6 blocks
  ahead → walk to Kopp → maja / torn / liumägi cards (Kopp builds the one picked, with Piilu and Tilk) → watch →
  🧱 and three blocks → the colour palette and one more block → Tilk's thirsty bed (a tap waters it and the carrots
  pop up) → Piilu pops up and leads to the trampoline chest → the command builder opens with Kopp chosen → free play.
  If the child does nothing, the robot comes over after 20 seconds and asks again. On the walk step Kopp comes all the
  way, and Piilu shows the way again. The game clock stands still during the intro, and the robots skip their own
  schedule.
- **One control at a time**: `shown(control)` in `game.svelte.ts` hides the HUD, the robot faces and 💡 until their
  step unlocks them. `ui/Onboarding.svelte` draws a pulsing ring and a pointing hand on the next thing to tap (a
  button, Kopp, the bed or the chest). When that is off screen, the hand points at the ground a few blocks towards it
  (`render/marks.ts`). Tapping a robot or an object during the intro walks the avatar instead of opening panels.
- **Fly-in** (`render/flyIn.ts`): a 5-second flight over the island that blends into the follow camera.
- **Session end**: 2 minutes before the limit the sky goes to sunset (`renderer.sunset()`) and Kopp says
  "Päike läheb looja…". At the limit the buttons disappear, the `bedtime` command sends every robot to its pad, the
  page takes a picture of each build finished today (a new `built` event) and of each heap of the child's own blocks
  (`sim/diary.ts`, `render/photo.ts`), and the world is saved. `ui/SessionEnd.svelte` then shows the pictures and
  Kopp's "Täna ehitasid sa nii palju! Head ööd, saar!". There are no numbers and no buttons; the parent gear stays on
  top.
- **Parent area**: "Alusta tutvustust uuesti" sets the intro of the world the game opens back to the avatar step.
  Steps the world can no longer do are skipped (the bed is gone, the chest is already open).
- `doc/playtests/M2.md` was added with the checklist, for the parent to fill in.

**Files changed**
- Created: `src/lib/sim/{onboarding,diary}.ts` (+ tests), `src/lib/render/{flyIn,photo,marks}.ts`,
  `src/lib/ui/{AvatarPicker,Onboarding,SessionEnd}.svelte`, `tests/e2e/intro.e2e.ts`, `doc/playtests/M2.md`,
  `doc/screenshots/013-{avatar,walk,carrots,free-play,session-end}.png`, `doc/todo/021-splitGamePage.md` (Backlog).
- Modified: `sim/{world,tick,rules,serialize}.ts`, `sim/robots/{brain,orders,buildJob}.ts`, `shared/save.ts` (`intro`,
  defaulting to null, so older saves still load), `game.svelte.ts`, `play-clock.ts`, `save-client.ts`,
  `input/{orderTool,objectTool}.ts`, `render/{scene,sky,avatar,thumbnails}.ts`, `ui/{Hud,RobotBar,Gear}.svelte`,
  `routes/+page.svelte`, `routes/vanem/+page.{server.ts,svelte}`, `i18n/et.ts`, `static/voice/manifest.json`,
  `tests/e2e/{parent,island}.e2e.ts`, `tests/e2e/robi.d.ts`, tests, `CLAUDE.md`, `package.json` (0.12.0).
- Deleted: `ui/TimeUp.svelte`, plus `et.ui.timeUp` and its recording ("Aeg on läbi" is replaced by Kopp's goodbye).

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 698 passed. 99.3 % of lines in `src/lib/sim/` are covered (`onboarding.ts` 98.9 %, `diary.ts` 100 %).
- [x] `npm run test:e2e`, on the files this change touches (`intro`, `parent`, `persistence`, `voice`, `island`):
  - `intro.e2e.ts` passes 3 of 3, twice: the whole flow by taps (16 min), Kopp coming over after 20 s, and resuming
    after a reload.
  - `parent.e2e.ts` passes all but the gear test: the session end, "Alusta tutvustust uuesti", PIN setup and lock, and
    restoring a snapshot.
  - `persistence.e2e.ts` passes, and so do 2 of the 3 tests in `voice.e2e.ts`.
  - Three tests time out on this machine: `island` (canvas colours within 20 s), the gear's 3-second press (6 s to
    navigate) and `voice` "every category and object card" (240 s). They time out the same way on an untouched `main`
    checkout here, so this change did not cause them. The machine has no GPU (`E2E_GPU=1` gives Vulkan on llvmpipe),
    the load average was 5–6 on 4 cores, and the plain `/?test` page draws 1–2 frames a second.
  - `builder`, `building`, `objects`, `movement`, `robots` and `life` were not re-run. A `?test` page without `intro`
    behaves as before: every control is shown, nothing is locked, and `world.intro` is null.
  - Note for this machine: the shell's default Node (24.14) has no `Uint8Array.toBase64`. Running the unit tests needs
    Node 26 (`~/.nvm/versions/node/v26.15.1`).
- [ ] M2 playtest with the child: for the parent (`doc/playtests/M2.md`).

**Acceptance criteria**
- [x] A fresh world plays the whole five-minute flow with taps only, one control at a time: "a fresh world plays…" in
  `intro.e2e.ts`. It checks which HUD buttons exist at each step and takes a screenshot of each step
  (`test-results/intro/`, five of them in `doc/screenshots/013-*.png`).
- [x] A child who does nothing still moves on: "a child who does nothing…" sets the step's timer near 20 s (the fast
  clock), then expects "Ma tulen ise…" and the step to move on while the avatar stays put. The unit test also checks
  that nothing is said during the first 19.5 s.
- [x] Reloading mid-onboarding resumes at the same step: "reloading in the middle…" (and the round trip in
  `onboarding.test.ts`).
- [x] The session end shows the sunset, saves, and shows today's builds, with no countdown numbers: "a 1-minute session
  ends with a sunset…" in `parent.e2e.ts`. It expects Kopp's sunset line, the robots at home, at least one picture, no
  digits and only the gear button, and checks after a reload that the block was saved.

**Deviations**
- **The clock stands still during the intro.** A game day is 10 real minutes, so five minutes of intro would have ended at
  20:00, in the dark, with the robots going to charge. The robots also skip their own schedule until the intro is over.
- **The "robot comes over" fallback is used on every waiting step, not just the walk.** Every 20 seconds the step's
  robot comes over and asks again (Tilk says "Vajuta peenrale!"). On the walk step Kopp's arrival ends the step; Piilu
  shows the way to the chest again.
- **A ring and a pointing hand instead of a glowing path to Kopp.** When the target is off screen, the hand points at
  the ground towards it.
- **The colour step opens the existing 🧱 palette** (12 colours and 4 materials), not a separate colour wheel. The
  carrots pop up by the bed turning ripe straight away. There are no extra sparkles, but the tap's own animation plays.
- **Kopp builds the picked card at once, in front of the child**, without the see-through preview. The full builder
  with its preview comes in the last step.
- **"Alusta tutvustust uuesti" resets the intro of the world the game opens; it does not make a new world.** A new
  world ("Uus maailm") always plays the intro.
- **The pictures are taken when time is up, not when each build finishes.** A build undone since then is left out.
- **"Aeg on läbi" (`et.ui.timeUp`) and its recording are removed**: Kopp's goodbye replaces it. No new lines were
  needed, because every line in plan 02 › D was already recorded in task 009.
- `+page.svelte` grew to about 275 lines. Splitting it is filed as `doc/todo/021-splitGamePage.md` (Backlog).
