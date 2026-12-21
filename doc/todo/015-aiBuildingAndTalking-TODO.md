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

## Notes from 014 (the gateway)

- `/api/ai/plan` exists: POST `{ text, robot }` → `{ plan, source }`, `{ offline, plan | null, line }` or
  `{ blocked, line }` (`src/lib/server/ai/gateway.ts`). The `Plan` shape is in `src/lib/shared/plan.ts` and
  `doc/plan/05-data-models.md`. Objects come as `{ def, count }`: `planToJobs` places them round the build.
- The offline matcher is `src/lib/sim/robots/offlineMatch.ts`; the client can call it directly when the
  server is unreachable.
- Step 7 ("Olen siin") is done: the parent area's button sets `ai.hereUntil` for 3 hours.
- `/api/ai/talk` can reuse `call()` and `suitable()` in the gateway: add a `talk()` next to `plan()`.
