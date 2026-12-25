# 04 — AI agent architecture

## Five layers, and who runs them

| # | Layer (the request's §3) | Where | Uses an LLM? |
| --- | --- | --- | --- |
| 1 | **Game simulation**: movement, collision, inventory, construction, world rules | `sim/` in the browser | never |
| 2 | **Robot behaviour**: schedules, a state machine, a job queue, reactions, ideas | `sim/robots/` | never |
| 3 | **AI planning**: a free request → a structured plan | `/api/ai/plan` | yes: Sonnet 5.5 |
| 4 | **AI dialogue**: an answer to the child's words, in Estonian | `/api/ai/talk` | yes: Haiku 5.5 |
| 5 | **World generation**: a description → structures and objects | inside the plan (as a `build`) | yes, through 3 |

Most of what a robot does all day is layers 1–2, at no cost and offline. The LLM is used only when
the child asks for something new, or speaks freely. That is roughly 10–30 calls a session, not one per frame.

## Robot brain (layer 2)

Each robot has a **state machine** and a **job queue**:

```
 idle ─▶ schedule picks an activity ─▶ walking ─▶ working ─▶ idle
   ▲                                               │
   └──── child task / help request / reaction ◀────┘   (child tasks always jump the queue)
```

- **Schedule** by game hour (`sim/robots/schedule.ts`). Kopp: inspect → a small project of its own → inspect.
  Tilk: water → harvest → plant → water → feed the chickens. Piilu: patrol points of interest → "discover". At
  20:00 all three go to the charging station until 06:00. All of this follows fixed rules. What they say about it is at
  most one line a minute, and nothing in calm mode.
- **Reactions:** the simulation sends events (`ObjectPlaced`, `BuildDone`, `NightFell`). A robot within
  12 blocks may walk over and react with a line from the bank: "Oo, uus torn! Kui kõrge!" There is a
  cool-down of at least 60 s, so the child isn't interrupted.
- **Help requests:** small fixed jobs the child can say yes to ("Kas aitad kasta?"). This is the first
  taste of an adventure, and nothing is lost by ignoring one.
- **Ideas (💡):** about 20 rules read the world. Chickens without a fence → "Tee kanadele aed". Lake
  without a bridge → "Ehita järvele sild". 3 matching ideas are shown as picture cards.
- **Cooperation:** a build is split into **subtasks by skill**. Piilu fetches the block pile
  (`transport`), Kopp builds (`build`), Tilk plants around it (`plant`). The code makes the split, so it is
  free and shows up every time.

## Capabilities: the only things a robot can do

```
move(to)                 build(blueprint, at, rot)       collect(item)
plant(seed, at)          harvest(bed)   water(bed)       explore(place | treasure)
talk(lineId | text)      transport(what, from, to)       help(robot, taskId)
create(objectDef)        ← M4, Vidin only
```

Every capability is a function in `sim/robots/` that turns into ordinary commands. A robot can only
use the capabilities on its own list (Kopp cannot `plant`). There is no `eval`, no free-form code and no
direct access to the engine: **an LLM produces data, and the simulation decides what that data may do.**

## The planning flow (layers 3 and 5)

The child says: *"Ehita mulle suur puumaja, kus on bassein ja kolm liumäge."*

1. **Understand.** The gateway sends: a cached system prompt (the robots, their skills, the catalogue
   of structures and objects with their parameters, Estonian style rules, safety rules), a compact world
   summary (free areas, recent builds, the robots' memory) and the request. The LLM must answer in the
   `Plan` JSON schema (structured outputs).
2. **Plan.** It answers:
   ```json
   { "robot": "kopp", "intent": "build",
     "say": "Äge mõte! Ehitan suure puumaja, basseini ja kolm liumäge.",
     "build": { "name": "Suur puumaja", "parts": [
       { "template": "treehouse", "params": { "size": "L", "color": "wood" }, "at": [0, 0, 0] },
       { "template": "pool",  "params": { "w": 6, "d": 4 }, "at": [9, 0, 0] },
       { "template": "slide", "params": { "height": 4 }, "attach": { "to": 0, "side": "east" } },
       { "template": "slide", "params": { "height": 4 }, "attach": { "to": 0, "side": "south" } },
       { "template": "slide", "params": { "height": 4 }, "attach": { "to": 0, "side": "west" } } ] },
     "helpers": [ { "robot": "tilk", "cap": "plant", "what": "flower", "around": "build" } ] }
   ```
3. **Materials.** The code expands the templates into blocks and objects, and checks the limits: the
   footprint fits a free spot, at most 2,000 blocks, at most 30 objects. Creative mode has no shortage.
   Piilu still carries a block pile over, because that's fun to watch.
4. **Build.** A preview (see-through) → the child taps ✔ → robots work, animated (about 20 blocks a
   second, with a sound per row). ✋ Stopp at any time.
   The game finds the place itself: each part stands on its own ground, moves aside when something is in
   the way, and the loose objects go round the first part (`planToJobs.ts`, `findPlanSite`). When it does
   not all fit, a smaller part of the plan is shown instead.
5. **Show.** The camera turns to the build. "Valmis! Vaata!"
6. **Change it.** The build is ordinary blocks and objects tagged with a `buildId`. ↶ removes it in
   one step, and any piece can be recoloured, moved or removed by hand.

**When it isn't supported**, the plan has `intent: "approximate"`, and `say` offers the closest thing
from the catalogue: "Lendavat autot ma veel teha ei oska. Kas ehitan sulle raketi?" The offered thing is in the plan, so the
preview shows it and ✔ builds it, even when it is still locked in a treasure chest. The prompt lists what exists. The schema allows only catalogue ids (an `enum`), so the model *cannot* name an object that doesn't exist.

**When AI is off, over budget or offline,** the **offline matcher** runs instead: Estonian keyword
stems ("puumaja", "torn", "sild", "liumä…") are mapped to templates, and the command builder always
works. Simple requests still work. Complex ones get "Mu mõttemootor puhkab täna…" and the 💡 cards.

## Dialogue (layer 4)

- About 90 % of robot speech is **fixed lines** from the bank (`i18n/et.ts` + recordings), chosen by event.
- The LLM speaks only when the child says something free to a robot, or a new build deserves a fresh
  comment (at most 1 a minute). The answer is ≤ 2 sentences, ≤ 140 characters, in the robot's persona.
- **Persona prompt** (one per robot), with the rules from `kid-mode.md` built in: you are a robot and a
  computer program, not a friend. Never say that you love or miss the child. Never ask the child to come
  back. Never ask for names, addresses, photos or kindergartens. Nothing scary or violent ("funny monsters
  are fine"). Sadness or a secret → "Räägi sellest kodus täiskasvanule." Short everyday Estonian, the
  informal "sina".
- Every LLM sentence passes the output check (06) before it is spoken.
- **Talk or wish?** (`input/wish.ts`) Words that sound like a wish go to `/api/ai/plan`, the rest to
  `/api/ai/talk`. The talker answers `{ wish: true }` when it was a wish after all, and the game asks for a plan.
- The child speaks (🎤), or a parent types the wish at `/vanem` ("Kirjuta lapse soov robotile").

## 🛠️: an older child changes the game itself (#43)

- For a child whose parent has ticked it at `/vanem`. The child talks with Kopp (🎤 or typing) on a card of its own, and Kopp is funny
  there, for a 13-year-old (`prompts/maker.ts`). It answers `{ say: 1–3 lines, task: null | { title, what } }`: only talk, or a change to make.
- **Nothing is made before ✔.** Then `server/maker.ts` puts the task in the queue on GitHub (an issue and
  `doc/todo/NNN-slug-TODO.md` on `main`, through `gh`). The coding agent of the kanban runner makes it, `scripts/update.sh` brings it to the
  server, and the page opens the new game at a quiet moment (`ui/Newer.svelte`). The card shows ⏳, ✅ or 🙋 (a grown-up has to help).
- The repository is public, so only the model's own text goes there, never the child's words. At most 5 tasks a day.

## Memory: what robots remember

- Memory is **made from game events, not from the conversation**. For example:
  `{ day: 3, kind: "built", what: "treehouse", near: "järv", with: "child" }`. When used in a prompt, it
  becomes short Estonian lines: "3. päeval ehitasime koos järve äärde puumaja."
- At most 30 facts per robot. Old ones fold into "favourites" counts (for example, built 5 towers).
- Robots never store the child's own words. Those exist only in the parent's AI log (06).
- The robot spoken to gets its own memory in the prompt, until it has mentioned an earlier build once in the session.
- That is enough for "Eile ehitasime koos puumaja! Kas paneme sellele katuse?", and it is private by design.

## Provider adapter

```ts
interface LlmProvider {
  id: string;                                   // "claude-code" | "anthropic" | "openai-compatible"
  generate<T>(req: {
    model: string; system: string; messages: { role: "user" | "assistant"; content: string }[];
    schema: z.ZodType<T>; maxTokens: number;
  }): Promise<{ data: T; usage: { input: number; cachedInput: number; output: number } }>;
}
```

- `anthropic.ts`: structured outputs with the schema from `z.toJSONSchema()`, prompt caching on the system
  block, and a timeout of 12 s. `openai-compatible.ts`: `response_format: json_schema`, for OpenAI,
  Ollama or UT HPC.
- `claude-code.ts`: runs `claude -p --json-schema` on the server machine, so the AI is paid by the Claude
  subscription signed in there (about 3 s a line, no API key). It is the default. Without the `claude`
  program the gateway uses the API key, if there is one. Only for the family's own server: a game
  that others play over the internet uses `anthropic.ts` with an API key.
- The gateway does the rest the same way for every provider: input check → budget → call → `zod.parse`
  → output check → log → reply. A provider error or invalid JSON → one retry → the offline matcher.
- The model names and prices live in `settings.json`, so a new model is a setting, not a code change.

## Latency: a child waits about 3 seconds before giving up

- At once (< 100 ms): the robot looks up, gears spin, "Hmm, las ma mõtlen…" (pre-recorded).
- The plan usually arrives in 2–6 s. The robot walks to the build spot meanwhile.
- New lines are spoken through `/api/tts` with a cache. While one is being made, the robot "hums". After
  8 s there is a pre-recorded fallback, and the speech bubble still shows the icons.
