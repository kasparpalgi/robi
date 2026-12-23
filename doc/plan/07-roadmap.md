# 07 — Roadmap, testing and risks

## F. Milestones (each one ends playable and is tried by the child)

| Milestone | The child can… | Tasks (follow-up files in `doc/todo/`) |
| --- | --- | --- |
| **M1 — Klotsisaar** (block island, no AI) | walk around the island, build with blocks, place and change 27 objects, find it all again tomorrow | 002 scaffold · 003 simulation core · 004 movement & camera · 005 block building · 006 object catalogue · 007 save & snapshots · 008 parent area |
| **M2 — Robotid ärkavad** (the robots wake up, no AI) | meet Kopp, Tilk and Piilu, hear them speak Estonian, give them jobs with the picture command builder, watch builds go up, help on the farm, find treasures, play the first five minutes | 009 voice lines · 010 robots & builds · 011 living island · 012 command builder · 013 onboarding & session end |
| **M3 — Robotid mõtlevad** (the robots think, AI). **MVP done** | ask for anything ("suur puumaja kolme liumäega"), get a preview, see it built, talk to the robots, speak instead of tapping | 014 AI gateway · 015 AI building & talking · 016 voice input |
| **M4 — Leiutajad** (inventors) | invent new objects with Vidin from parts and behaviours ("lendav auto"), switch world rules ("kõik loomad lendavad") | planned in 017 |
| **M5 — Seiklused** (adventures) | take small adventures made from their own builds, a cave, a second island, invent missions for the robots | planned in 017 |
| **M6 — Elav saar** (living island) | see weather, more animals, ridable machines, sounds of the island | planned in 017 |

M4–M6 are kept loose on purpose. Watching the child play M1–M3 will show what to build next.
Task 017 re-plans them after the MVP playtest.

### Re-plan of M4–M6, 22 Dec 2026 (provisional: waits for the M3 playtest)

Task 017 was to re-rank M4–M6 from the playtest notes, but `doc/playtests/M1.md`–`M3.md` are still empty. This is
what is known so far, and the order it points to. No M4–M6 card is written until `M3.md` is filled in.

| What we know | Where it is from |
| --- | --- |
| The parent asked "what is the goal … the challenge part", then for challenges against a robot with a difficulty, and for multiplayer | the parent's own test, `doc/todo/archive/026-notes-DONE.md` item 3 |
| That became three races (🏆), built before any M4–M6 work | 027, 028 |
| On the MateBook the child played about 22 minutes on 22 Dec: the intro, a path, a tower, a house and a bridge with Kopp, carrots and flowers with Tilk, the trampoline found with Piilu. **The AI was never called** (0 calls), so no free wish has been tried yet, and no race either | `data/` on the MateBook (`ai.json` memory, `settings.json` usage) |
| Writing and family multiplayer were asked for as their own threads | 022 |

**Provisional order.** (1) **M5 first, as goals:** adventures from templates over the child's own builds and missions the child
invents for the robots, because a goal is what the parent missed (026) and the races already give the shape of one. The cave
and the second island come after the first adventure. (2) **M4 next:** Vidin and world rules. The free wish (M3) has not been
tried by the child yet, and inventing builds on it, so it waits for the M3 playtest to show whether they wish for things that
move or fly ("lendav auto"). (3) **M6 last**, unchanged: weather, more animals, ridable machines, sounds. (4) 022 (writing,
multiplayer) runs beside these whenever the parent releases it: planned in 09 and 10, cards 029–033.

**What turns this into cards:** the M3 playtest. `doc/playtests/M3.md` now also asks what decides the order. When it is
filled in, moving card 017 back to the agent list writes the next milestone as Backlog cards.

**Order and dependencies.** 002 → 003 → 004 → 005 → 006, with 007 → 008 any time after 003.
Then 009 → 010 → 011 → 012 → 013 → 014 → 015 → 016, and 017 after the M3 playtest. Each file names
what it depends on. Moving a Backlog card to the agent list starts that task.

## Testing

| Level | What | Tool, and when |
| --- | --- | --- |
| Unit | simulation: every command and its undo, determinism (same seed and commands → same world hash), collision, A* paths, blueprint output inside bounds, the robot state machine on a fake clock, save → load round trip, migrations | Vitest, every task, `npm test` |
| Schema | zod schemas against fixtures: valid plans, plans with an unknown id, too many blocks, broken JSON | Vitest |
| Gateway | safety filter cases (Estonian bad words, contact details), budget cut-off, the provider adapter against **recorded** replies (no live calls in tests) | Vitest |
| AI evaluation | `tests/ai-eval/requests.et.json`: about 60 child-like requests, including speech-recognition mistakes, impossible wishes and unsafe ones. Checks: every answer valid, the right intent, no unsafe line. The parent marks how natural the Estonian sounds | `npm run eval:ai`, run by hand with a key (014, 015) |
| End-to-end | the game loads, onboarding steps advance, place a block → reload → it's still there, the PIN gate works, AI off still works | Playwright on the installed Chrome (SwiftShader WebGL when headless), screenshots in `tests/e2e/__screens__/` |
| Performance | fps with 2,000 blocks and 60 objects on the family laptop | the dev overlay (`?fps`), each milestone |
| **Playtest** | the child plays 15 minutes alone while the parent watches, at the end of M1, M2 and M3 | a checklist in `doc/playtests/` (below) |

**Playtest checklist** (the parent fills it in, 5 minutes): Did he start without help? Where did he
get stuck, and for how long? What did he try that didn't work (→ backlog)? What made him laugh? Did he
want to keep going at the sunset? Did he show someone what he built?

## Risks and answers

| # | Risk | Answer |
| --- | --- | --- |
| 1 | A six-year-old can't steer with keyboard and mouse together | tap to walk with path-finding. The camera follows by itself |
| 2 | Estonian speech recognition fails on children (about 1 word in 6 wrong) | voice is optional. Match against the known words first. Always read back with icons + ✔ before acting |
| 3 | LLM latency (2–6 s) feels broken | an instant "thinking" animation and line. The robot walks while it waits. Fixed lines play from local files |
| 4 | The LLM returns nonsense or something unsafe | structured outputs + zod + game rules + a second-opinion check. The offline matcher as a fallback (04, 06) |
| 5 | The LLM's Estonian sounds machine-translated | hand-written fixed lines for 90 % of speech. Style examples in the prompt, short replies, a parent-rated eval set |
| 6 | Neurokõne's free API changes or goes down | fixed lines are files in the repo. A cache for new lines. An adapter for Azure `et-EE` voices if needed |
| 7 | Slow on the family laptop | instanced chunks, a 64 × 64 island, one shadow light, a quality switch |
| 8 | Too much built before the child tries it | three playtests by M3. M4–M6 are re-planned from what was seen |
| 9 | The child treats the robots as friends | robots say they are robots. No affection, no "come back". Capped sessions. AI off by default |
| 10 | A frustrated child | no failing. Everything can be undone. Daily snapshots. Robots never criticise |
| 11 | Coding agents over-build | one session per task, files under 200 lines, a simplify pass in every task (dev-kit `/todo`) |

## Follow-up files written by this task

`002`–`017` in `doc/todo/`. They have no suffix, so they go to the **Backlog**, and the parent releases
them one at a time. Each one has its model and effort, what it depends on, acceptance criteria and
verification steps. The runner opens a GitHub issue for each one and may renumber a file to match
its issue. If that happens, the task numbers in these plan files are off by the same amount.
