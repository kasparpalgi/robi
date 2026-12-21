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
