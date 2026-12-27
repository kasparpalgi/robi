# 05 — Data models

Five separate things are stored, each in its own file, as the request asks ("keep game state and AI
state separate"). All of them are zod schemas in `src/lib/shared/`, and each type below is
`z.infer` of its schema. The sketches show the shape. Task 003 wrote the real `WorldSave` in
`src/lib/shared/save.ts` with the fields that exist so far. Each later task adds its own fields with
`.default(…)`, so an older file still loads. Only a change that breaks old files bumps `version`
(now 2: task 034 made `player` the first of the `players`).

```
data/
├─ settings.json                       Settings (parent only)
├─ profiles.json                       Profile[]: who plays, and what is each child's own (037)
├─ learning.json                       Learning by profile: which letters and words each child has learnt (09)
├─ worlds/<worldId>/world.json         WorldSave: game state
├─ worlds/<worldId>/ai.json            AiState: robot memory and idea history
├─ worlds/<worldId>/snapshots/YYYY-MM-DD.json   a daily copy of world.json
├─ worlds/<worldId>/snapshots/YYYY-MM-DDTHHMMSS.json   a save that came too late: another computer had the island (10)
└─ logs/ai-YYYY-MM-DD.jsonl            AiLogEntry: one line per AI call (kept 30 days)
```

## Game state (`world.json`)

```ts
type Vec3 = [x: number, y: number, z: number];      // whole blocks, y is up
type Rot = 0 | 1 | 2 | 3;                            // quarter turns

interface WorldSave {
  version: 2;                                        // migrations run on load
  id: string; seed: number;                          // the seed drives every random event
  createdAt: string; savedAt: string;
  clock: { day: number; minute: number };            // game time. 1 day = 10 real minutes
  size: Vec3;                                        // [64, 32, 64]
  blocks: string;                                    // base64 run-length [count, block] pairs. 0 = air, 1..48 = colour×material,
                                                     // 49..53 = grass, dirt, sand, rock, water (sim/world.ts). 54..56 = snow, ice, bark: only on the second island
  objects: ObjectInstance[];
  robots: RobotState[];
  players: { id: string; pos: [number, number, number]; avatar: { look: number; color: number }; hat: number }[];   // `p1` is the child whose island it is
  treasures: { id: string; at: Vec3; found: boolean }[];   // `id` is the catalogue object inside, locked until found
  album: { friends: FriendKind[]; stars: number; rounds: number; things: string[] };   // what the adventures have brought (12, sim/quest/, sim/voyage/). `things`: catalogue objects from the second island, locked until found
  isle: { blocks: string; objects: ObjectInstance[]; gone: string[] } | null;   // the second island (sim/voyage/built.ts): only what differs from how it is made. In `blocks` 255 = as made, `gone` = ids taken away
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
  id: string; source: "schedule" | "child" | "reaction" | "ai";
  cap: Capability; args: Record<string, unknown>;    // args are checked per capability (sim/robots/capabilities.ts)
  step: number;                                      // pieces done, so a build resumes after a reload
  buildId?: string;                                  // the build it belongs to: one undo entry
  after?: string;                                    // waits until no robot has this job left (Piilu → Kopp → Tilk)
}

type Capability = "move" | "build" | "collect" | "plant" | "water" | "harvest"
  | "explore" | "talk" | "transport" | "help" | "create";
```

Task 011 left three things out of the save because they follow from the rest:

- **Farm:** a carrot bed is an object, and its `state.stage` says it all: 0 empty, 1 sown (thirsty), 2 watered,
  3 ripe. A tap or Tilk takes it on by one. The step from 2 to 3 happens at 06:00 (`sim/farm.ts`).
- **Animals:** two hens belong to each coop and a frog to the lake, so they start there after a load (`sim/animals.ts`).
- **Unlocked objects:** an object is locked while its treasure is not `found` (`sim/treasure.ts`).

`challenge` (tasks 027 and 028) was here until task 037, and is now in the child's profile (below). It holds for each race (`tower`, `carrots`, `chest`, `boat`) the most stars won, the losses in a row, and how many steps
the robot holds back for each number of stars (`sim/challenge.ts`). A save from task 027 had only the tower's, without a name, and still loads.
The difficulty itself is `raceLevel` in the same profile. A race is not saved: a save in the middle of one has the island without it.

The charging station (id `station`) and the chests (`chest-<object>`) are objects whose def is `hidden`: not in 🎠,
and not the child's to move. `wake(world, calm)` in `sim/life.ts` adds them once, also to an older world.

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
  | "open" | "shake" | "bounce" | "spin" | "roll" | "wave" | "splash" | "drive" | "float" | "rise" | "launch";
```

A tap changes `state` (`on`, `stage`) directly and is not undoable. A ride (`slideAvatar`, `swingAvatar`, `nap`) is a
short path in the player's `ride` that the tick follows; it needs the avatar within 4 blocks (`tooFar` otherwise). A car or a boat is ridden with `Player.seat` and `world.trips` (`sim/drive/`), which are not saved: the object stands where it was driven.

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
holds the last 100 entries and is not saved. What a robot does by itself (`source: "schedule"`) is applied with
`group = null` and gets no entry: ↶ belongs to the child.

## The AI plan (output of `/api/ai/plan`)

Task 014 wrote the real one in `src/lib/shared/plan.ts`. It is also the JSON schema the model answers in, so it
keeps to what structured outputs allow: every field is required (an empty list means none) and there are no
maps, so `params` is a list of name–value pairs and a part's place is `x`, `z` or an `attach`.

```ts
interface Plan {
  robot: RobotState["id"];
  intent: "build" | "plant" | "explore" | "transport" | "help" | "talk" | "approximate";
  say: string;                                       // ≤ 140 chars, Estonian
  build: { name: string; parts: PlanPart[] };        // ≤ 12 parts; "" and [] when nothing is built
  objects: { def: string; count: number }[];         // ≤ 10; placed round the build by the game
  helpers: { robot: RobotState["id"]; cap: "plant" | "transport"; what: "flower" | "tree" | "blocks" }[];
}
interface PlanPart {
  template: string;                                  // a blueprint id
  params: { name: string; value: string }[];         // digits become numbers: paramsOf(part)
  x: number; z: number;                              // blocks from the first part, when not attached
  attach: "none" | "north" | "east" | "south" | "west" | "top"; to: number;   // to an earlier part's index
}
```

`template` and `def` are **enums of the catalogue ids**, generated into the JSON schema, so the model
can't make one up. The server checks the schema, and each part's params against its blueprint. The simulation
then checks the rules: the robot has the capability, the result fits a free spot, and the budgets hold
(≤ 2,000 blocks, ≤ 30 objects).

`/api/ai/plan` (POST `{ text, robot }`) answers one of: `{ plan, source: "ai" | "offline", line? }`,
`{ offline: true, plan | null, line }` (AI off, over the budget, or the model failed twice: the offline
matcher's plan, if any) or `{ blocked: true, line }`. `line` is the voice id of a fixed, recorded line.

`/api/ai/talk` (POST `{ text, robot, remember }`) answers one of: `{ say }` (≤ 140 characters), `{ wish: true }`
(it needs a plan), `{ offline: true, line }` or `{ blocked: true, line }`.

## AI state (`ai.json`)

```ts
interface AiState {
  memory: Record<RobotState["id"], MemoryFact[]>;    // ≤ 30 each, made from game events (sim/robots/memory.ts)
  favourites: Record<string, number>;                // "tower": 5
  // ideasShown: { id: string; day: number }[]       // so 💡 doesn't repeat itself: comes with the cards (012)
}
interface MemoryFact { day: number; kind: "built" | "helped" | "found" | "planted"; what: string; near?: string; with?: "child" }
```

The game sends it with the world, as `ai` in the body of `PUT /api/world`, and gets it back the same way. The server
keeps it in its own file. A missing or damaged `ai.json` is an empty memory, and never stops the world from loading.

## Settings (`settings.json`, parent only)

```ts
interface Settings {
  pinHash: string;                                   // scrypt hash, set on first visit to /vanem
  ai: { mode: "off" | "with-parent" | "solo";
        planner: ModelRef; talker: ModelRef; checker: ModelRef;
        check: boolean;                              // the second opinion on every answer
        dailyCalls: number; monthlyBudgetUsd: number; spentThisMonthUsd: number;
        month: string; calls: { date: string; count: number };   // what the spend and the count belong to
        hereUntil: number };                         // "with a parent nearby": the parent's "Olen siin" lasts till then
  voice: { tts: boolean; stt: boolean; sttProvider: "azure" | "openai" | "uthpc" | "none" };
  calmMode: boolean; quality: "low" | "high";
  guestsPlay: boolean;                               // the child may let a guest play on the island (10). Off by default
}
interface ModelRef { provider: "claude-code" | "anthropic" | "openai-compatible"; model: string;
                     inPerMTok: number; outPerMTok: number; cachedPerMTok: number }
```

API keys are **not** in `settings.json`. They are server environment variables (`.env`), never sent to the browser.

## Who plays (`profiles.json`)

```ts
interface Profile {                                  // no age
  id: string;                                        // "k1", "k2", …
  look: 0..5; color: 0..7;                           // the face to tap, and the avatar on the island
  name: string;                                      // up to 12 letters, from /vanem; '' for none. Only shown: not in the save, to the AI or to a guest
  session: { minutes: number; perDayMinutes: number; extraToday: number };   // 15, 60, 0
  usage: { date: string; seconds: number };          // played today
  reading: boolean;                                  // learning to read (09)
  raceLevel: 0 | 1 | 2; challenge: Challenge;        // how hard the races are, and how they have gone
}
```

There is always at least one. The first (`k1`) is made when the server starts and there is no file yet: from the `settings.json` and the island
of before task 037. A `learning.json` of that time is `k1`'s.

## AI log (`logs/ai-*.jsonl`, parent only)

```ts
interface AiLogEntry {
  t: string; kind: "plan" | "talk" | "check" | "stt";
  robot?: string; input: string;                     // what the child said, after the input check
  output?: unknown; blocked?: "input" | "output" | "budget" | "off" | "invalid";
  model: string; usage: { input: number; cachedInput: number; output: number }; costUsd: number; ms: number;
}
```
