# 05 — Data models

Four separate things are stored, each in its own file, as the request asks ("keep game state and AI
state separate"). All of them are zod schemas in `src/lib/shared/`, and each type below is
`z.infer` of its schema. The sketches show the shape. Task 003 wrote the real `WorldSave` in
`src/lib/shared/save.ts` with the fields that exist so far. Each later task adds its own fields with
`.default(…)`, so an older v1 file still loads. Only a change that breaks old files bumps `version`.

```
data/
├─ settings.json                       Settings (parent only)
├─ worlds/<worldId>/world.json         WorldSave: game state
├─ worlds/<worldId>/ai.json            AiState: robot memory and idea history
├─ worlds/<worldId>/snapshots/YYYY-MM-DD.json   a daily copy of world.json
└─ logs/ai-YYYY-MM-DD.jsonl            AiLogEntry: one line per AI call (kept 30 days)
```

## Game state (`world.json`)

```ts
type Vec3 = [x: number, y: number, z: number];      // whole blocks, y is up
type Rot = 0 | 1 | 2 | 3;                            // quarter turns

interface WorldSave {
  version: 1;                                        // migrations run on load
  id: string; seed: number;                          // the seed drives every random event
  createdAt: string; savedAt: string;
  clock: { day: number; minute: number };            // game time. 1 day = 10 real minutes
  size: Vec3;                                        // [64, 32, 64]
  blocks: string;                                    // base64 run-length [count, block] pairs. 0 = air, 1..48 = colour×material,
                                                     // 49..53 = grass, dirt, sand, rock, water (sim/world.ts)
  objects: ObjectInstance[];
  robots: RobotState[];
  animals: AnimalState[];
  player: { pos: Vec3; avatar: { look: number; color: number } };
  unlocked: string[];                                // catalogue ids found as treasure
  treasures: { id: string; at: Vec3; found: boolean }[];
  farm: { at: Vec3; crop: "carrot" | "flower"; stage: 0 | 1 | 2 | 3; wateredDay: number }[];
  onboarding: { step: number; done: boolean };
  customDefs: ObjectDef[];                           // M4: objects the child invented
  rules: WorldRule[];                                // M4: "animals fly", …
}

interface ObjectInstance {
  id: string; defId: string;                         // defId is in the catalogue or customDefs
  at: Vec3; rot: Rot; size: "S" | "M" | "L";
  colors: number[];                                  // palette indexes, one per colour slot
  buildId?: string;                                  // set when it is part of a robot build (one undo)
  state?: Record<string, number | boolean>;          // door open, lamp on, …
}

interface RobotState {                               // task 010 wrote the real one (RobotSave in shared/save.ts)
  id: "kopp" | "tilk" | "piilu";                     // "vidin" comes in M4
  pos: [number, number, number];                     // feet, in blocks (robots walk smoothly)
  queue: Job[];                                      // the current job is first. Activity, path and aim are not saved
}

interface Job {
  id: string; source: "schedule" | "child" | "help" | "ai";
  cap: Capability; args: Record<string, unknown>;    // args are checked per capability (sim/robots/capabilities.ts)
  step: number;                                      // pieces done, so a build resumes after a reload
  buildId?: string;                                  // the build it belongs to: one undo entry
  after?: string;                                    // waits until no robot has this job left (Piilu → Kopp → Tilk)
}

type Capability = "move" | "build" | "collect" | "plant" | "harvest"
  | "explore" | "talk" | "transport" | "help" | "create";
```

## Catalogue (code, not save data)

Task 006 wrote the real catalogue in `src/lib/sim/catalog/` (types in `types.ts`, one data file per category,
tap actions in `actions.ts`). It differs from the first sketch in a few ways that the code now defines:

```ts
interface ObjectDef {
  id: string;                                        // "slide", "rocket", or "custom-…"
  nameEt: string; voiceId: string;                   // "Liumägi", "obj.slide"
  category: "loodus" | "talu" | "mänguväljak" | "sõidukid" | "maja" | "lõbus";
  parts: Part[];                                     // the model, built from primitives
  colors: number[]; colorSlots: number;              // the default palette index of each colour slot
  sizes: ("S" | "M" | "L")[];
  tap: TapAction;                                    // see below
  footprint: Vec3;                                   // whole blocks before rotation: x, height, z
  boxes?: Box6[]; shut?: Box6[];                     // what is solid, if less than the footprint; `shut`: only while state.on is off
  seat?: Vec3; exit?: Vec3;                          // where the avatar rides (slide, swing, trampoline, bed)
  burst?: number[];                                  // colours of what flies out when tapped
  behaviours?: Behaviour[];                          // M4: "floats", "flies", "glows", …
}

interface Part {
  shape: "box" | "cylinder" | "sphere" | "cone" | "pyramid" | "wedge";   // a wedge is high at its back (−z)
  at: Vec3; size: Vec3;                              // the part's centre and its width, height and depth, in blocks
  rot?: Vec3; slot?: number; hex?: number;           // a colour slot the child can change, or a fixed colour
  when?: "on" | "off" | 1 | 2 | 3;                   // drawn only while state.on is set / not set / state.stage ≥ n
  glow?: boolean;                                    // shines in its own colour
}

// Tap actions. Those that change state or the avatar run in the sim (tapObject → catalog/actions.ts),
// the rest only play a render animation (render/anim.ts).
type TapAction = "toggle" | "grow" | "slideAvatar" | "swingAvatar" | "trampoline" | "nap"
  | "shake" | "bounce" | "spin" | "roll" | "wave" | "splash" | "drive" | "float" | "rise" | "launch";
```

A tap changes `state` (`on`, `stage`) directly and is not undoable. A ride (`slideAvatar`, `swingAvatar`, `nap`) is a
short path in `world.player.ride` that the tick follows; it needs the avatar within 4 blocks (`tooFar` otherwise).

interface Blueprint {                                // sim/blueprints/ (task 010): house, treehouse, tower…
  id: string;                                        // its name is the voice id `things.<id>`
  params: z.ZodObject;                               // e.g. { w: 4..10, d: 4..10, floors: 1..3, color }, all with defaults
  generate(p): { blocks: [Vec3, number][]; objects: Omit<ObjectInstance, "id">[] };   // no randomness, so a reload rebuilds the same
}
// expand(id, params, at) places it in the world (blocks bottom row first, then objects) and gives its box;
// anchors(box) gives where attachments go: the middle of each side, and of the top.
```

## Commands: the only way to change the world

```ts
type Command =
  | { t: "placeBlock"; at: Vec3; block: number } | { t: "removeBlock"; at: Vec3 }
  | { t: "placeObject"; def: string; at: Vec3; rot: Rot; size: "S" | "M" | "L"; colors: number[] }
  | { t: "editObject"; id: string; patch: Partial<Pick<ObjectInstance, "at" | "rot" | "size" | "colors">> }
  | { t: "removeObject"; id: string } | { t: "tapObject"; id: string }
  | { t: "assignTask"; robot: RobotState["id"]; task: { cap: Capability; args } }  | { t: "stopRobots" }
  | { t: "walkTo"; at: Vec3 } | { t: "undo" } | { t: "redo" };
```

`apply(world, cmd, group?)` returns `{ ok: true, undo: Change[] } | { ok: false, reason }`. An undo entry holds
the exact values from before (`{ at, block }` or `{ id, obj }`), not inverse commands, so undo can never
fail a rule. A robot build passes its `buildId` as `group` and gets **one** undo entry. The undo stack
holds the last 100 entries and is not saved.

## The AI plan (output of `/api/ai/plan`)

```ts
interface Plan {
  robot: RobotState["id"];
  intent: "build" | "plant" | "explore" | "transport" | "help" | "talk" | "approximate";
  say: string;                                       // ≤ 140 chars, Estonian
  build?: { name: string; parts: PlanPart[] };       // ≤ 12 parts
  objects?: { def: string; at?: Vec3; count?: number }[];
  helpers?: { robot: RobotState["id"]; cap: Capability; what?: string; around?: "build" }[];
}
type PlanPart = { template: string; params: Record<string, string | number> }
  & ({ at: Vec3 } | { attach: { to: number; side: "north" | "east" | "south" | "west" | "top" } });
```

`template` and `def` are **enums of the catalogue ids**, generated into the JSON schema, so the model
can't make one up. The server checks the schema. The simulation then checks the rules: the robot has the
capability, the parameters are within each blueprint's `params`, the result fits a free spot, and the
budgets hold (≤ 2,000 blocks, ≤ 30 objects).

## AI state (`ai.json`)

```ts
interface AiState {
  memory: Record<RobotState["id"], MemoryFact[]>;    // ≤ 30 each, made from game events
  favourites: Record<string, number>;                // "tower": 5
  ideasShown: { id: string; day: number }[];         // so 💡 doesn't repeat itself
}
interface MemoryFact { day: number; kind: "built" | "helped" | "found" | "planted"; what: string; near?: string; with?: string }
```

## Settings (`settings.json`, parent only)

```ts
interface Settings {
  pinHash: string;                                   // scrypt hash, set on first visit to /vanem
  session: { minutes: number; perDayMinutes: number; extraToday: number };   // 15, 60, 0
  ai: { mode: "off" | "with-parent" | "solo";
        planner: ModelRef; talker: ModelRef; checker: ModelRef;
        dailyCalls: number; monthlyBudgetUsd: number; spentThisMonthUsd: number };
  voice: { tts: boolean; stt: boolean; sttProvider: "azure" | "openai" | "uthpc" | "none" };
  calmMode: boolean; quality: "low" | "high";
}
interface ModelRef { provider: "anthropic" | "openai-compatible"; model: string;
                     inPerMTok: number; outPerMTok: number; cachedPerMTok: number }
```

API keys are **not** in `settings.json`. They are server environment variables (`.env`), never sent to the browser.

## AI log (`logs/ai-*.jsonl`, parent only)

```ts
interface AiLogEntry {
  t: string; kind: "plan" | "talk" | "check" | "stt";
  robot?: string; input: string;                     // what the child said, after the input check
  output?: unknown; blocked?: "input" | "output" | "budget" | "invalid";
  model: string; usage: { input: number; cachedInput: number; output: number }; costUsd: number; ms: number;
}
```
