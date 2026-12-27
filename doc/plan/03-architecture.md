# 03 — Technical architecture

## C. The shape of it

One SvelteKit app on a home machine. The game itself runs in the child's browser. The server keeps
the world files and is the only thing that talks to AI and speech services, so API keys never reach the browser.

```
 Browser (the child's screen)                     SvelteKit server (home machine)
 ┌──────────────────────────────────────┐         ┌───────────────────────────────────┐
 │ Svelte 5 HUD: big buttons, cards     │         │ /api/world    load / save / snaps │
 │      │ commands         ▲ view state │         │ /api/ai/plan  ┐                   │
 │      ▼                  │ ($state)   │  fetch  │ /api/ai/talk  ├ AI gateway (04)   │
 │ Simulation: pure TS, fixed 20 Hz     │ ──────▶ │ /api/ai/check ┘ safety·budget·log │
 │   world grid · entities · commands   │         │ /api/tts      Neurokõne + cache   │
 │   undo · robot brains · validation   │         │ /api/stt      speech adapter      │
 │      │ snapshot each frame           │         │ /api/parent   PIN, settings, log  │
 │      ▼                               │         └──────────────┬────────────────────┘
 │ Renderer: three.js (reads only)      │                        │ data/ (git-ignored)
 │ Input: tap/keys → commands           │                        ▼ worlds/, settings.json, logs/
 └──────────────────────────────────────┘
```

**The simulation is the only thing that changes the world.** The HUD, the input layer and the robot
brains all send it **commands** (`PlaceBlock`, `AssignTask`, `Undo`…). The simulation checks each one
against the game rules, applies it and records how to undo it. The renderer only *reads* the state. That gives:

- **determinism:** a fixed tick, a seeded random number generator, and no `Date.now()` or `Math.random()` in `sim/`.
- **testing without a browser:** `sim/` imports neither `three` nor `svelte`, and Vitest runs it in Node.
- **safe AI:** an AI plan is only data, turned into commands and checked like a tap (04, 06).

## Technology choices

| Need | Choice (version on 20 Dec 2026) | Why, and the alternative turned down |
| --- | --- | --- |
| App and server | **SvelteKit 3.5**, `adapter-node` 6 | the requested stack. Server routes are the AI gateway, so there is no separate back end |
| UI | **Svelte 5.63, runes only** | `$state`/`$derived` for the HUD. No stores. No Svelte inside the 60 fps render loop |
| Language | **TypeScript 7** (strict) | one language for sim, server and schemas |
| 3D | **three.js 0.187** | see the comparison below |
| Collision | our own grid box-vs-block check in `sim/` | deterministic and tiny. Rapier (0.21) could be added if ridable physics were ever needed |
| Schemas | **zod 4** | one schema validates the AI's output, the save files and the API bodies, and `z.toJSONSchema()` feeds the LLM's structured outputs |
| Storage | JSON files: `data/worlds/<id>/world.json` (atomic write) + `snapshots/YYYY-MM-DD.json` | no database to run. Saves are about 100–500 KB. `node:sqlite` is the next step if that ever isn't enough |
| LLM | `@anthropic-ai/sdk` 1.23 behind our `LlmProvider` interface, plus a small OpenAI-compatible adapter | covers Claude, OpenAI, a local Ollama and the University of Tartu (UT HPC) LLM API without changing game code |
| Speech | TartuNLP Neurokõne TTS (HTTP). Speech-to-text through an adapter (Azure `et-EE`, OpenAI or UT HPC `whisper-large-v3-turbo-et`) | free Estonian voices. Speech-to-text is chosen by testing (task 016) |
| Audio | the Web Audio API with a 50-line wrapper | no Howler needed |
| Tests | **Vitest 5**, **Playwright 1.66** | unit tests for sim, schemas and gateway. End-to-end on the installed Chrome (`channel: 'chrome'`), with SwiftShader WebGL when headless |

## Rendering engine comparison

Measured on 20 Dec 2026 in a scratch project: the same scene (camera, two lights, 4,096 instanced boxes)
bundled with esbuild, minified and tree-shaken.

| | **three.js 0.187** | Babylon.js 9.40 |
| --- | --- | --- |
| Bundle for that scene | **529 KB, 132 KB gzipped** | 1,595 KB, 372 KB gzipped |
| What it is | a renderer and a scene graph. You add the rest | a full engine: physics (Havok), GUI, audio, gizmos, an inspector |
| What we would use from Babylon | — | little: the HUD is Svelte HTML (better for big touch buttons), physics isn't needed, and gizmos are too fiddly for a six-year-old |
| Ecosystem and examples | the largest. CC0 low-poly models (Kenney) load as glTF | good and well documented, smaller community |
| Coding agents' fluency | highest: the most code in the world uses it | good |
| Svelte fit | Threlte 8 exists. We skip it on purpose to keep the render loop out of Svelte | no native wrapper |
| WebGPU | `WebGPURenderer` available. We start on WebGL2 | mature WebGPU engine |
| TypeScript | types from `@types/three` (kept in step, 0.187) | written in TypeScript |

**Decision: three.js.** It is less than half the download, and the agents that will write most of
this code know it best. Babylon's extras solve problems this game doesn't have. The renderer is about
6 files behind one `Renderer` interface, so changing engines later would mean rewriting `render/`
only, never `sim/`.

**Look:** stylised low poly, *not* the Minecraft look. Blocks have bevelled edges, a soft pastel palette, and
ambient occlusion baked into vertex colours, with rounded characters. Objects are built in code from simple
shapes (box, cylinder, sphere, cone, wedge), so the same "parts" system can later describe objects the
child invents (M4). No external model files are needed for the MVP. The meadow has grass, flowers and pebbles that sway and
make room for what is built, the avatars wear clothes, a backpack and a tail, and feet and wheels raise dust (#61).

**Performance budget:** 60 fps on the family laptop, at least 30 fps on a 2020 iPad. Blocks are drawn
with one `InstancedMesh` per material in 16 × 16 chunks. 1 shadow-casting light at 1024². A quality switch is in the parent area.

## H. Initial project structure

```
robi/
├─ src/
│  ├─ lib/
│  │  ├─ sim/                  pure TS: no three, no svelte, no DOM
│  │  │  ├─ world.ts           block grid (Uint8Array), entities, bounds
│  │  │  ├─ commands.ts        command types, apply, undo stack
│  │  │  ├─ tick.ts  rng.ts    fixed 20 Hz step, seeded random numbers
│  │  │  ├─ collide.ts path.ts box collision, grid A* for tap-to-walk (`down.ts`: off an edge)
│  │  │  ├─ catalog/           object definitions as data (parts, colours, tap actions)
│  │  │  ├─ blueprints/        structures with parameters: house(w, d, floors)…
│  │  │  └─ robots/            schedule, state machine, plan → commands, validation
│  │  ├─ render/               three.js: scene, chunks, objects, robots, camera, picking
│  │  ├─ input/                pointer, keys and touch → commands
│  │  ├─ audio/                sound effects and voice-line playback
│  │  ├─ ui/                   Svelte components: Hud, CommandBuilder, Catalog, Onboarding
│  │  ├─ i18n/et.ts            every player-facing string, each with a voice-line id
│  │  ├─ shared/               zod schemas used by client and server (save, plan, settings)
│  │  └─ server/               server only (SvelteKit keeps it out of the browser)
│  │     ├─ ai/                gateway.ts, providers/, prompts/, safety.ts, budget.ts
│  │     ├─ speech/            tts.ts, stt.ts
│  │     └─ store/             worlds.ts, settings.ts, log.ts
│  └─ routes/
│     ├─ +page.svelte          the game: the canvas and the UI (lib/session.ts starts and ends it, lib/play.ts runs it)
│     ├─ vanem/                the parent area (PIN)
│     └─ api/                  world, ai, tts, stt, parent
├─ scripts/gen-voices.ts       record the fixed lines into static/voice/
├─ static/voice/               pre-recorded robot lines (committed, about 5 MB as Opus/OGG)
├─ tests/e2e/                  Playwright
└─ data/                       git-ignored. Worlds, settings, logs
```

Files stay under 200 lines. Each folder in `sim/` gets its own unit tests next to the code (`*.test.ts`).
