> Run with: Opus 5.5 / high
> Machine: dell

# AI gateway: provider adapter, structured plans, safety layers, budget, AI log

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# AI gateway: provider adapter, structured plans, safety layers, budget, AI log

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `04-ai-agents.md` and `06-safety.md` in full). This slice:

> Server-side AI gateway. Configurable LLM provider. … Design an adapter architecture so different LLM providers can be used without rewriting game logic. … Use structured, schema-validated AI responses. … Never allow an LLM to directly execute arbitrary code or manipulate the game engine. … Do not expose API keys in the browser. … Parent-controlled AI access and usage limits. Safe, moderated Estonian conversations.

## Analysis

- Depends on: 008 (settings), 010 (blueprints and the catalogue as enums), 012.
- Affected files: `src/lib/server/ai/{gateway,budget,safety,prices}.ts`, `src/lib/server/ai/providers/{anthropic,openai-compatible}.ts`, `src/lib/server/ai/prompts/{system,personas,style}.ts`, `src/lib/shared/plan.ts`, `src/routes/api/ai/{plan,check}/+server.ts`, `src/lib/server/store/log.ts`, `src/routes/vanem/` (the AI settings and log page), `tests/ai-eval/`.
- Read the claude-api skill and the current docs first: structured outputs (`output_config.format` / the SDK's zod helper), prompt caching and the model ids `claude-sonnet-5-5` / `claude-haiku-5-5`. Prices on 20 Dec 2026: Sonnet 5.5 $2 / $10, cache hits $0.10; Haiku 5.5 $0.10 / $0.50 per million tokens (up to 100k-token prompts).
- Check Anthropic's guidelines for organisations serving minors (support article 9307344) for a child-safety system prompt, and use it if one is offered.

## Implementation Plan

1. `shared/plan.ts`: the `Plan` zod schema from 05. Template and object ids are generated as enums from the catalogue. `say` ≤ 140 characters.
2. `LlmProvider` (04) and two adapters. Anthropic: structured outputs, a cached system block, a 12 s timeout, `usage` → cost. OpenAI-compatible: `response_format: json_schema` via `fetch` (no new dependency).
3. `safety.ts`: input normalisation, a blocklist of about 150 Estonian and English stems, contact-detail scrubbing, and an output check. `/api/ai/check`: a Haiku yes/no second opinion with a tiny schema.
4. `budget.ts`: the daily call cap and monthly USD budget from `settings.json`. Over the limit → `{ offline: true }`.
5. `gateway.ts`: input → budget → provider → `zod.parse` → output check → log → reply. Invalid answer → one retry → offline.
6. Prompts: the robots, their capabilities, the catalogue with parameter ranges, the world summary, the memory lines, the `kid-mode.md` rules, Estonian style examples.
7. The offline matcher (`sim/robots/offlineMatch.ts`): Estonian keyword stems → templates and objects. It is always tried first for exact hits (no cost).
8. Parent area: the AI mode (off / with a parent nearby / solo), the models, the caps, this month's spend, and the AI log viewer (blocked calls in red).
9. `tests/ai-eval/requests.et.json`: about 60 requests (normal, misheard, impossible, unsafe), and `npm run eval:ai` prints a table.

## Acceptance criteria

- [ ] "Ehita mulle suur puumaja, kus on bassein ja kolm liumäge" returns a valid plan with a treehouse, a pool and 3 slides (live eval output in Results).
- [ ] A recorded reply with an unknown template id or invalid JSON never reaches the client: retry, then offline (unit test with fixtures).
- [ ] Unsafe inputs in the eval set are blocked before the LLM, or answered with a fixed line. None gets an unsafe reply (eval table).
- [ ] With the budget at $0, or AI switched off, `/api/ai/plan` returns `offline` and the game still builds from the offline matcher (test + e2e).
- [ ] No API key or provider URL appears in the client bundle (`grep` of `build/client`).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run eval:ai` (a live run with the parent's key, cost noted in Results)
- [ ] `/security-review`

*GitHub issue #14 — end the commit subject with* `(#14)`*.*

_From Kanban card `352cc408-db70-4f67-91ef-6028708b7593`, moved to the agent list._

_GitHub issue #14 — end the commit subject with `(#14)`._
