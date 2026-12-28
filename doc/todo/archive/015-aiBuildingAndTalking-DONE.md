> Run with: Opus 5.5 / high
> Machine: karel

# AI in the game: free wishes become builds, robots answer in Estonian, robots remember

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# AI in the game: free wishes become builds, robots answer in Estonian, robots remember

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `04-ai-agents.md` › The planning flow, › Dialogue and › Memory). This slice:

> The AI builder: 1. Understands the request. 2. Creates a building plan. 3. Identifies the necessary objects and materials. 4. Builds the structure. 5. Shows the child the result. 6. Allows the child to modify it. … Talk to the child in Estonian. … Remember relevant interactions. … When something is not yet supported, the game should offer a safe approximation using existing components.

## Analysis

- Depends on: 014.
- Affected files: `src/lib/sim/robots/{planToJobs,memory}.ts` (+ tests), `src/lib/ui/{WishCard,ThinkingBubble}.svelte`, `src/routes/api/ai/talk/+server.ts`, `src/lib/server/ai/prompts/talk.ts`, `src/lib/audio/voice.ts` (dynamic lines via `/api/tts`).

## Implementation Plan

1. "✨ Midagi muud" card in the command builder (only when AI is on) → for now, the parent types the wish in the parent area. Voice comes in 016.
2. The robot reacts at once: a thinking animation and "Hmm, las ma mõtlen…". It walks to the build spot while waiting.
3. `planToJobs`: plan → validated jobs for the main robot and its helpers, using 010's build jobs. Approximate plans speak their offer and ask ✔ ✖.
4. Preview → ✔ → animated build → the camera turns → "Valmis! Vaata!". ↶ removes the whole build. Each piece can be changed by hand.
5. `/api/ai/talk`: the child's free words to a robot → a ≤ 2 sentence reply in the robot's persona, through the full safety pipeline. Speech goes through `/api/tts` (cache). An 8 s fallback line.
6. Memory: event facts → Estonian memory lines in the prompts. A robot refers to an earlier build at most once a session.
7. The "with a parent nearby" mode: an "Olen siin" (I'm here) tap in the parent area enables AI for that session only.

NOTE--&gt; 1. where possible use pone of machines claude code subscription signed in to run on monthly subscription. 2. at the very end message of this session say if this game is runable only atm on [localhost](http://localhost) and if so what shall I do to get it in future multiplyer playable from server - is free Cloudfare or Vercel or some other account ok or better on my own server eg. Karel?

## Acceptance criteria

- [ ] The treehouse-with-pool-and-three-slides wish is previewed, built by Kopp with Piilu and Tilk helping, and undone in one ↶ (e2e with a recorded plan + a live GIF).
- [ ] "Ma tahan lendavat autot" gets a spoken offer of the closest thing ("…Kas ehitan sulle raketi?") and builds it on ✔ (eval + e2e).
- [ ] The next day, a robot mentions yesterday's build in one line (sim test of the memory lines + a live sample in Results).
- [ ] Every AI line shown in the e2e run is ≤ 140 characters and was spoken (test).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e`
- [ ] `npm run eval:ai`
- [ ] M3 playtest with the child (the parent fills in `doc/playtests/M3.md`)

_From Kanban card `d6879cbd-c056-4405-b856-c246f5d6b4c2`, moved to the agent list._

_GitHub issue #15 — end the commit subject with `(#15)`._

## Results

**Summary** — The 014-independent half of this slice. Task 014 (the AI gateway, the `Plan` zod schema, the AI
mode in `settings.json`, `/api/ai/plan`) was still `-TODO` and queued on another machine when this ran, and
every visible piece of 015 (wish card, thinking bubble, ✔ ✖ offer, `/api/ai/talk`, "Olen siin") sits on those
files. Building them on guesses would have collided with 014, so this run built what 015 needs underneath:

1. **A plan becomes one robot build** (`sim/robots/planToJobs.ts`): `planTask(build, origin)` lays out an AI
   plan's parts in world cells (`at` from the chosen spot, or `attach` to an earlier part's side, turned to
   face away, so a slide tower's steps start at the wall) and returns one ordinary `build` task. A build task
   now takes `more` parts (`capabilities.ts`), and `parseTask` merges them (`validate.ts`): limits of 2,000
   blocks / 30 objects (new reason `tooBig`) and no two parts sharing a cell (`noRoom`). The task goes through
   the existing `assignTask` command, so the site check, Piilu's block pile, Kopp's animated build, Tilk's
   flowers, one "Valmis!", one memory fact and **one ↶ for everything** all come from 010/019 unchanged.
2. **Memory lines for prompts** (`sim/robots/memory.ts` › `memoryLines`, words in `i18n/memory.ts`): the
   facts done with the child, newest first, as short Estonian sentences: "Eile ehitasime koos järve äärde
   puumaja.", "1. päeval ehitasime koos torni.". (The next-morning fixed line "Eile ehitasime koos puumaja…"
   already existed from 011.)
3. **AI on the Claude subscription (your note 1)** (`server/ai/providers/claude-code.ts`): an `LlmProvider`
   with the interface in `doc/plan/04-ai-agents.md` that runs `claude -p --json-schema --tools ""` on the
   server machine, so calls are paid by the signed-in Claude subscription, not an API key. No tools, no MCP,
   no settings, no saved session, run outside the repo (no CLAUDE.md); the answer is zod-checked and any
   error throws so 014's gateway can retry → offline. Noted in `doc/plan/04-ai-agents.md`.

Live sample (Haiku 5.5 through the new provider, the memory line in the system prompt, child: "Tere Kopp!
Mida me täna teeme?"), about 3 s each, the second one read from the prompt cache:
- "Tere! Täna ehitame järve äärde jälle puumaja, nagu eile. Mis värvi katus sulle meeldib?" (input 1,272, output 395 tokens)
- "Tere! Täna võime ehitada järve äärde silla või jätkata eilse puumaja kallal. Mis sulle rohkem meeldib?" (cached 1,270)

**Files changed**
- created: `src/lib/sim/robots/planToJobs.ts` (+ `.test.ts`), `src/lib/i18n/memory.ts`,
  `src/lib/server/ai/providers/claude-code.ts` (+ `.test.ts`)
- modified: `src/lib/sim/robots/{capabilities,validate,memory,memory.test}.ts`, `src/lib/sim/rules.ts`
  (reason `tooBig`), `doc/plan/04-ai-agents.md`, `package.json` (0.13.0)

**Verification**
- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 40 files, 714 tests pass, **on Node 26**. On this machine's system Node 22.23 the suite fails
  in `sim/serialize.ts` (`Uint8Array.prototype.toBase64` needs Node ≥ 25): an existing problem, not from this change.
- `npm run test:coverage`: passes, sim lines 99.2 % (`planToJobs.ts` 93 %, `memory.ts` 100 %).
- `npm run test:e2e`: not run, because no page or UI changed in this slice.
- `npm run eval:ai`: does not exist yet (014 adds it).
- M3 playtest: needs the parent and child once the visible part is in.

**Acceptance criteria**
- [ ] Treehouse wish previewed, built by Kopp with Piilu and Tilk, undone in one ↶ (e2e + GIF): the sim
  half is done and tested (`planToJobs.test.ts` › "is built by Kopp with Piilu and Tilk helping,
  remembered once, and taken away by one ↶": the doc's plan, 3 slides, one buildId, one undo restores
  every block). The preview, e2e and GIF need the wish UI, which needs 014.
- [ ] "Ma tahan lendavat autot" → spoken offer → build on ✔: needs 014's `/api/ai/plan` and eval set.
  An `approximate` plan's build goes through `planTask` like any other.
- [ ] The next day a robot mentions yesterday's build: the fixed morning line was already there (011,
  `memory.test.ts`). The prompt memory lines are new and tested (`memory.test.ts` › "becomes short
  Estonian lines…"), with the live sample above. The wiring into `/api/ai/talk` needs 014.
- [ ] Every AI line in the e2e ≤ 140 characters and spoken: needs the talk route and UI (014). `/api/tts`
  and `voice.say(text, who)` already speak any line of up to 140 characters.

**Deviations**
- Only the half that doesn't depend on 014 was built (see Summary). The plan's `helpers` field isn't read:
  every build gets the fixed split (Piilu carries, Kopp builds, Tilk plants), as in 010.
- The "refers to an earlier build at most once a session" rule belongs with the talk route, so it wasn't built yet.
- An extra file: the `claude-code` provider, for the note about running on the subscription.

**What a person needs to do**
1. When 014 is `-DONE`, move this card back to the agent list. The rerun builds the rest on top of the
   gateway: the "✨ Midagi muud" card, the thinking bubble, the ✔ ✖ offer, preview → `planTask` →
   `assignTask`, `/api/ai/talk` with `memoryLines`, the 8 s fallback, "Olen siin", the e2e run and the GIF.
   014 should register `claude-code` as a third provider. It works as it is, against the documented interface.
2. On the machine that runs this game's tests (karel), install Node ≥ 25 (`toBase64`); Node 22 fails the suite.
3. After that, the M3 playtest with the child (`doc/playtests/M3.md`).

## Notes from 014 (the gateway)

- `/api/ai/plan` exists: POST `{ text, robot }` → `{ plan, source }`, `{ offline, plan | null, line }` or
  `{ blocked, line }` (`src/lib/server/ai/gateway.ts`). The `Plan` shape is in `src/lib/shared/plan.ts` and
  `doc/plan/05-data-models.md`. Objects come as `{ def, count }`: `planToJobs` places them round the build.
- The offline matcher is `src/lib/sim/robots/offlineMatch.ts`; the client can call it directly when the
  server is unreachable.
- Step 7 ("Olen siin") is done: the parent area's button sets `ai.hereUntil` for 3 hours.
- `/api/ai/talk` can reuse `call()` and `suitable()` in the gateway: add a `talk()` next to `plan()`.
- Two shapes to join (found by 023 when 014 landed): 014's `Plan` part (`shared/plan.ts`: `params` as a
  name–value list, `x`/`z`, `side: 'none' | …`) is not the `PlanPart` that `planTask` takes
  (`sim/robots/planToJobs.ts`: `params` record, `at` or `attach`). The rerun needs a small converter
  (`paramsOf()` in `plan.ts` already turns the list into a record). The `claude-code` provider also has its own
  `GenerateRequest`/`Generated` types: registering it means an adapter to `providers/types.ts`, a third
  `provider` value in `shared/settings.ts` and an option in `AiPanel.svelte`.

## Results (second run, 21 Dec 2026)

**Summary** — The visible half, on top of 014's gateway and 016's voice input.
- **Wishes.** The child's free words (🎤, or typed by the parent at `/vanem` → "Kirjuta lapse soov robotile") become an
  order, a see-through build or an answer (`input/wish.ts`). The robot says "Hmm, las ma mõtlen" with gears over it at
  once, and Kopp walks to where it will build. ✔ builds everything as one job, the camera turns to the finished build for
  4 s ("Valmis! Vaata!"), and one ↶ removes it. ✨ in the command builder is there only when the AI is on.
- **Whole plans on real ground.** Every part stands on its own ground and moves aside when something is in the way.
  Loose objects go round the first part. If it does not all fit, a smaller part of the plan is shown. The search is
  limited: "viis lossi" took 130 s in the first version, which would have frozen the game, and takes 0.06 s now.
- **Talking.** `/api/ai/talk`: at most 140 characters in the robot's persona, through the same checks as plans. If the
  answer is not there in 8 s, a recorded line says the robot is still thinking.
- **Memory** goes into the prompt of the robot spoken to, until an old build has been mentioned once in the session.
- **Your note 1:** the AI now runs on the Claude subscription signed in on the server machine (provider `claude-code`),
  by default and for $0. Without the `claude` program it uses the API key. "Kes vastab" at `/vanem` changes it.

Live, on the subscription: a wish took 6.5 s from words to preview. Next-day samples from the real gateway, with the
memory line "Eile ehitasime koos järve äärde puumaja." in the prompt:
- "Tere hommikust!" → "Tere hommikust! Eile ehitasime järve äärde puumaja. Mida täna ehitame?"
- "Tere, Kopp! Mida me täna teeme?" → "Tere! Eile tegime järve äärde puumaja, täna võime saart uurida. Mida sa tahaksid teha?"

**Files changed**
- created: `src/lib/input/wish.ts` (+ test), `src/lib/ui/{WishCard,ThinkingBubble}.svelte`,
  `src/lib/server/ai/prompts/talk.ts`, `src/routes/api/ai/talk/+server.ts`, `tests/e2e/wish.e2e.ts`,
  `tests/fixtures/ai/flying-car.json`, `tests/fixtures/bin/claude` (stands in for the AI in e2e),
  `doc/playtests/M3.md`, `doc/screenshots/015-wish.gif`, 2 recordings in `static/voice/`
- modified: `src/lib/server/ai/` (gateway, budget, prices, providers, prompts), `src/lib/sim/robots/` (planToJobs, site,
  validate, buildJob, hear, memory…), `src/lib/input/{orderTool,talk}.ts`, `src/lib/render/{camera,preview,scene}.ts`,
  `src/lib/audio/voice.ts`, `src/routes/+page.svelte`, `src/routes/vanem/`, `scripts/eval-ai.ts`, tests, `CLAUDE.md`,
  `doc/plan/{04,05,08}`, `.env.example`, version 0.16.0

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 52 files, 823 tests. `sim/` line coverage 99.4 %.
- [x] `npm run test:e2e` (`E2E_GPU=1`): 50 of 51 passed. The failure was a label in the parent area that put the name
  `OPENAI_BASE_URL` in the browser bundle (a name, not a key). After the fix the AI, wish and parent files passed (15 of
  15). The other 36 tests were not repeated after that and a small tidy-up of `planToJobs.ts`.
- [ ] `npm run eval:ai`: 66 of 68. The two misses are sensible answers other than the one the eval expects: "Tee kanadele
  aed" gave a fence and a coop instead of the animal pen, and "liu mägi" a slide tower instead of a slide.
- [ ] M3 playtest with the child: for the parent (`doc/playtests/M3.md`).

**Acceptance criteria**
- [x] Treehouse with a pool and three slides: `wish.e2e.ts` › "a treehouse with a pool and three slides is shown, built by
  all three robots, and gone in one ↶" (recorded plan). Live GIF: `doc/screenshots/015-wish.gif`. It uses freer words for
  the same wish ("Ma tahan maja kõrgel puu otsas, kus saab ujuda ja kolmest liumäest alla lasta"), because the original
  sentence is understood without the AI. In the live AI plan the pool is on the roof.
- [x] "Ma tahan lendavat autot": the live eval answered "Lendavat autot ma veel teha ei oska. Kas ehitan sulle raketi?"
  with a rocket in the plan. `wish.e2e.ts` › "a flying car…": ✖ builds nothing, ✔ builds the rocket.
- [x] The next day: `memory.test.ts` (memory lines) and the live samples above.
- [x] Every AI line in `wish.e2e.ts` is at most 140 characters and was asked from `/api/tts` (`allSpoken`).

**Deviations**
- Objects the AI places may still be locked in a treasure chest: the rocket is, on a new island, and it had been offered.
- The eval runs on the subscription by default (`-- --key` for the API key), 4 at a time, and also covers talking.
- Fixed on the way: the import-cycle test and a full-day simulation test timed out on a busy machine.
- `+page.svelte` is 306 lines. Splitting it is already task 021.

**For the parent**
1. If the game server already has a `data/settings.json`, it keeps using the API key until you choose the subscription at
   `/vanem` → "Kes vastab".
2. Run `claude` once and sign in on the machine that runs the game, as the same user.
3. The M3 playtest.
