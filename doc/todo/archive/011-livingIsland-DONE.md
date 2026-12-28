> Run with: Opus 5.5 / high
> Machine: dell

# Living island: schedules, day and night, farm, treasures, animals, reactions, ideas, memory

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# Living island: schedules, day and night, farm, treasures, animals, reactions, ideas, memory

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `01-product.md` › Gameplay loops and `04-ai-agents.md` › Robot brain and › Memory). This slice:

> Characters should: move around independently. Have daily activities. … Ask for help. Cooperate with each other. Remember relevant interactions. Discover and react to changes in the world. Suggest new projects. … Discover hidden locations and treasures. … Collect resources and objects. … Day/night cycle.

No LLM: all of it follows fixed rules and works offline.

## Analysis

- Depends on: 010.
- Affected files: `src/lib/sim/robots/{schedule,reactions,ideas,memory}.ts` (+ tests), `src/lib/sim/{farm,treasure,animals}.ts` (+ tests), `src/lib/render/{sky,animals}.ts`, `src/lib/shared/ai-state.ts`, `src/lib/server/store/worlds.ts` (also saves `ai.json`).

## Implementation Plan

1. Day and night from the sim clock (1 day = 10 real minutes): the sun and sky colours, a calm night with stars, glowing windows and lamps that turn on. Robots walk to the charging station at night.
2. Schedules by game hour (04): Kopp inspects buildings and works on small projects of its own, Tilk waters, plants and harvests, Piilu patrols points of interest.
3. Farm: plant → water → grows over game days → harvest. Tilk's help request: "Mu porgandid on janus. Kas aitad mul kasta?"
4. Treasures: seeded spots (the beach, the cave, the forest). Piilu "discovers" one, says "Vaata, mida ma leidsin!" and leads the child there with sparkles. Opening one unlocks a catalogue object (`unlocked`, the lock from 006).
5. Animals with no speech: chickens near the coop and a frog by the lake, wandering by simple rules.
6. Reactions: `ObjectPlaced`/`BuildDone` within 12 blocks → a robot walks over and says a fitting line, with a cool-down of at least 60 s. Calm mode turns them off.
7. Ideas: about 20 rules over the world state (chickens without a fence, a lake without a bridge…) → `ideas(world)` returns ranked idea cards for 💡 (012).
8. Memory: event facts → `ai.json` (`AiState` from 05, at most 30 facts per robot), saved next to `world.json`. A fixed line uses one now and then ("Eile ehitasime koos torni!").

## Acceptance criteria

- [ ] Left alone for one game day, each robot follows its schedule and ends at the charging station (sim test + GIF of the night).
- [ ] Planting, watering and harvesting carrots works over 2 game days (sim test).
- [ ] Piilu leads the child to a treasure, and opening it unlocks an object in 🎠 Asjad (e2e).
- [ ] Robots react to a new object within 12 blocks at most once a minute, and never in calm mode (sim test).
- [ ] `ideas()` suggests a fence when there are chickens without one, and stops once there is one (test).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e`

_From Kanban card `80144de7-7088-415e-b452-7d4f647c781a`, moved to the agent list._

_GitHub issue #11 — end the commit subject with `(#11)`._

## Results

**Summary** — The island lives by itself, by fixed rules and offline. `wake(world, calm)` (`src/lib/sim/life.ts`) turns it on
for a new island and for a saved one, and adds a charging station, a first carrot bed and three treasure chests once.

- **Day and night** (`sim/day.ts`, `render/sky.ts`): sky, sun and fog colours follow the clock. The night is blue with stars
  and a moon. Lamps and windows light up at 20:00 and go out at 06:00.
- **Schedules** (`sim/robots/schedule.ts`): Kopp inspects buildings and does one small project a day (at most 4 it remembers),
  Tilk waters, harvests, plants and looks in on the chickens, Piilu patrols the named places (`sim/places.ts`). At 20:00 all
  three go to the station until 06:00. A job from the child comes first, and after ✋ they stand still for 20 s.
- **Farm** (`sim/farm.ts`, `robots/bedJob.ts`): sow → water → a night → ripe → harvest, by the child's tap or by Tilk. Once a
  day Tilk asks for help, waits 30 s and then waters by itself.
- **Treasures** (`sim/treasure.ts`, `robots/lead.ts`): chests on the beach, in the forest and in the cave hold the trampoline,
  the balloon and the rocket. These are dark 🎁❓ cards in 🎠 until found. Piilu fetches the child once a day and leads
  the way with sparkles.
- **Animals** (`sim/animals.ts`): two chickens for each coop and a frog by the lake. A fence or a low wall keeps chickens in.
- **Reactions** (`robots/reactions.ts`), **ideas** (`robots/ideas.ts`, 22 rules, each with its place and task for 012) and
  **memory** (`robots/memory.ts`, `shared/ai-state.ts`, saved as `ai.json`). Kopp says "Eile ehitasime koos torni!" the next morning.
- Small talk nobody asked for is at most one line a minute for all robots, and none in calm mode.
- Path-finding only checks objects where there are any. Two simulated days took 9 s before and about 1 s after.

**Files changed**
- Created: `src/lib/sim/{animals,day,farm,life,places,spots,treasure}.ts`, `src/lib/sim/catalog/island.ts`,
  `src/lib/sim/robots/{bedJob,ideas,lead,memory,reactions,schedule,speak}.ts`, `src/lib/render/{animals,sky,sparkles}.ts`,
  `src/lib/shared/ai-state.ts`, tests beside them, `src/lib/save-client.test.ts`, `tests/e2e/life.e2e.ts`,
  `doc/screenshots/011-night.gif`, four recordings in `static/voice/`.
- Modified: the sim core (`world`, `rules`, `commands`, `tick`, `path`, `serialize`, `island`), `sim/catalog/*`, `sim/robots/*`,
  `render/{scene,robots,thumbnails}.ts`, `save-client.ts`, `server/store/worlds.ts`, `api/world`, `Catalog.svelte`,
  `+page.svelte`, `playwright.config.ts`, `tests/e2e/objects.e2e.ts`, the plan docs and `CLAUDE.md`.

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 664 passed, 99.4 % of lines in `src/lib/sim/` covered.
- [x] `npm run test:e2e` on Chromium with the graphics card: 33 of 34 passed in one full run. The last one (`maja`) was out of
  date and passed 3 of 3 after its fix below.

**Acceptance criteria**
- [x] Left alone for one game day, each robot follows its schedule and ends at the charging station: `life.test.ts`,
  "night falls…" in `life.e2e.ts`, `doc/screenshots/011-night.gif`.
- [x] Planting, watering and harvesting carrots over 2 game days: `life.test.ts`.
- [x] Piilu leads the child to a treasure, and opening it unlocks an object in 🎠: "Piilu leads the child…" in `life.e2e.ts`.
- [x] Robots react within 12 blocks at most once a minute, and never in calm mode: `reactions.test.ts`.
- [x] `ideas()` suggests a fence when there are chickens without one, and stops once there is one: `ideas.test.ts`.

**Deviations** — Found by the full e2e run and fixed here:
- **Older bug, #18:** a save asked for during another save was dropped. `flush()` now waits its turn. See `018-…-DONE.md`.
- The two objects of the island itself (station, chest) also got a picture for 🎠, which has no card for them. They no longer do.
- The `maja` test naps in the bed last, and a new morning now puts lamps and windows out: the test expects that.
- `npm run test:e2e` could not start without Google Chrome. It now falls back to Chromium, and `E2E_GPU=1` uses the graphics card.
- A deprecated `{@const}` in `/vanem` (the one warning of `npm run check`).
