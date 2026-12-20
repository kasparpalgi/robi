## Project Configuration

### About Project

Robotisaar (working title): a 3D block-island sandbox in Estonian for a six-year-old, where
robots build, farm and explore on the child's orders, and AI only plans and talks. The plan is in
`doc/plan/` (start with `README.md`). Player-facing text is Estonian and kid-friendly (`doc/plan/02-child-experience.md`).

- **Repo**: kasparpalgi/robi
- **Stack** (planned, set up by task 002): SvelteKit 3 + Svelte 5 runes + TypeScript, three.js,
  zod, Vitest + Playwright. JSON files in `data/` for storage. The AI gateway is in `src/lib/server/ai/`.
- **Rule**: `src/lib/sim/` is pure TypeScript (no three, svelte or DOM). The world changes only through sim commands,
  and an AI plan is data that the simulation validates (`doc/plan/04-ai-agents.md`).

IMPORTANT: develop in the main branch. Commit and push changes when the task is
done. For any other tasks do not ask for permissions.

## How work happens here

Every request becomes **one markdown file in `doc/todo/`** holding the original
prompt at the top and the outcome at the bottom. That folder is the prompt history —
never rewrite the top of a file.

| Step                                  | Command            |
| ------------------------------------- | ------------------ |
| Turn a request into a task file       | `/plan <request>`  |
| Execute a task file                   | `/todo <number>`   |
| Check a change                        | `/verify`          |
| Audit auth / secrets / input handling | `/security-review` |

These come from the **`dev-kit` plugin** (`kasparpalgi/klarity-claude-kit`),
enabled for this repo in `.claude/settings.json`.
