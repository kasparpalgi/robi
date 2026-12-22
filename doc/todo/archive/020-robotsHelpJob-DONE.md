> Run with: Opus 5.6 / medium
> Machine: dell

# "Aita": a robot helps the child, or another robot, when asked

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.5 / medium

# "Aita": a robot helps the child, or another robot, when asked

## Original Requirement

Follow-up of #12. The plan (`doc/plan/02-child-experience.md` › The visual command builder) gives Kopp the jobs "ehita, too, **aita**, tule siia". The capability `help` still answers `notYet` (`src/lib/sim/robots/capabilities.ts`), so the builder does not offer it.

## Analysis

- The words, sentences ("Kopp tuleb appi.") and icon are ready: `et.jobs.help`, `et.sentences.*.help`, `JOB_ICONS.help`.
- To decide first: what a child sees when a robot "helps". For example: finish a build that ✋ left half done, or lend a hand to a robot that is working.

## Acceptance criteria

- [ ] "Aita" is on offer for each robot that can help right now, and something visible happens on ✔ (sim test + e2e).

*GitHub issue #20 — end the commit subject with* `(#20)`*.*

_From Kanban card `e15129e8-5b98-4e7f-bac1-1852cdb69312`, moved to the agent list._

_GitHub issue #20 — end the commit subject with `(#20)`._

## Results

**Summary** — "Aita" 🤝 works. The decision (Kaspar asked for whatever is best for a six-year-old): the picture always means one
thing, *let's finish this build together*.

- **Kopp is building** → Tilk or Piilu can help. The helper walks over and builds beside Kopp, twice as fast with one helper and three
  times with both. Kopp waits until the helper is there, because a build is so quick that the child would otherwise miss the help. At the
  end: "Aitäh! Nii läks kiiremini."
- **✋ or the end of a session left a build half done** → any robot's 🤝 brings the team back to finish it, also after a reload. If
  it was Tilk or Piilu, that robot builds along. It is still one build: one ↶ takes it all away.
- **Nothing to help with** → the card is not there. If the child says "aita" into the microphone then, the robot asks what to do today.
- By voice: "aita" and "tule appi" are understood. "Aita mul kasta" is still watering, and "aitäh" is not an order.

**Files changed**
- created: `src/lib/sim/robots/help.ts` (who can help with what), `helpJob.ts` (the helper at work), `help.test.ts`, `doc/screenshots/020-aita.png`
- modified: `src/lib/sim/robots/{brain,buildJob,capabilities,hear,menu,offlineMatch,orders,validate}.ts`, `src/lib/sim/{rules,serialize,world}.ts`,
  `src/lib/shared/save.ts` (`halted`, empty in older saves), `src/lib/game.svelte.ts`, `src/lib/input/orderTool.ts`,
  `src/lib/ui/CommandBuilder.svelte`, tests, `CLAUDE.md`, `doc/plan/02-child-experience.md`, `package.json` and its lock (0.18.0)

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings. `npm test`: 842 passed. Coverage of `sim/`: 99.37 % of lines.
- [x] "Aita" is on offer only for a robot that can help, and something visible happens on ✔: `help.test.ts`, `CommandBuilder.test.ts`, and the
      new e2e test in `builder.e2e.ts` (✋ → Tilk 🤝 ✔ → Kopp and Tilk both at work → the house is finished → one ↶).
- [x] e2e: every test has passed on this code, but not in one clean run. This laptop (`servo`, no real graphics card) draws so slowly that
      I ran them in parts, with one worker and a longer time limit. Two tests passed only with a longer wait inside the test (not committed): the
      3-second press on the gear and Piilu's treasure. Both fail the same way on `main` here. The camera-drag test failed once and then passed.

**Deviations**
- 🤝 is only about builds. Helping in the garden is not in it, because Kopp and Piilu cannot water or plant.
- No new recordings: every line was in the bank already.
- The tests need Node 25 or newer (`Uint8Array.toBase64`). The default here is 24.14, where 59 tests failed before any change. I ran them on 26.15.
- Asked during this task: Azure could not be chosen in `/vanem`. The page only needed a refresh, so nothing was changed.
