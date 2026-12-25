# Robotisaar — the plan

Plan for task #1 (`doc/todo/001-robiAiGameAnd-DONE.md`, which holds the original request), written
20 Dec 2026. It also uses the family's earlier research in `kasparpalgi/job` → `kids/README.md` and
`kids/kid-mode.md`.

| File | Covers (letters are from §14 of the request, numbers from §10) |
| --- | --- |
| [01-product.md](01-product.md) | **A** vision, **B** MVP spec, gameplay loops, the three modes (1, 2) |
| [02-child-experience.md](02-child-experience.md) | **D** first five minutes, child UI, Estonian voice and text (3) |
| [03-architecture.md](03-architecture.md) | **C** architecture, engine comparison, **H** project structure (4, 5) |
| [04-ai-agents.md](04-ai-agents.md) | AI agent architecture, capabilities, plans, dialogue, memory (6) |
| [05-data-models.md](05-data-models.md) | Saved world, AI state, settings, plan schema (7) |
| [06-safety.md](06-safety.md) | Safety architecture and parental controls (8) |
| [07-roadmap.md](07-roadmap.md) | **F** milestones, testing, risks, follow-up tasks (9, 10) |
| [08-parent-and-costs.md](08-parent-and-costs.md) | **E** parent checklist, **G** parent vs child, **I** costs (11, 12) |
| [09-reading.md](09-reading.md) | learning to read and write, and to work with AI robots (#22) |
| [10-together.md](10-together.md) | playing together in the family (#22) |
| [11-robot.md](11-robot.md) | a real robot on wheels, up to $200, with the same AI (#43) |
| [12-adventures.md](12-adventures.md) | adventures and games with friends: what is built, and what comes next (#46) |

## A. Vision in one paragraph

**Robotisaar** ("Robot Island", a working title) is a cosy 3D island made of chunky, colourful
blocks. A six-year-old builds whatever they can imagine there, and three robots live on the island,
work and build with them. The child is the boss: tap a robot, tap a job, tap a thing (or just say it)
and watch it happen. Everything can be changed and undone, and everything is still there tomorrow.
The game needs no reading, has no way to fail, no strangers and no shop.

## Design pillars

1. **The child is the boss.** The child gives directions and the robots follow them. Robots don't give the child lessons.
2. **See it happen.** Every tap gets a visible, animated answer within one second.
3. **Nothing breaks.** There is no game over or punishment. Every action can be undone and the game saves itself.
   Only a 🏆 race can be lost (#27): it can be run again at once, and it never changes the island.
4. **Fun without AI.** Building, robots, treasures and the farm all work offline. AI makes the world bigger.
5. **Honest robots.** The characters who talk are robots, and they say so. They have personalities, but
   they don't pretend to love the child and never pull him back into the game. This follows the parent's own rules in `kid-mode.md`.
6. **Talk, don't read.** Every action has a picture and a voice. Text is decoration for adults, unless the parent turns on
   learning to read (09). Even then nothing *needs* reading.

## Decisions taken (defaults; any can be changed)

| Topic | Decision | Why |
| --- | --- | --- |
| Engine | **Three.js** (plain, no Threlte) | 2.8× smaller (measured), and the simulation stays free of the UI framework. See 03 |
| Framework | SvelteKit 3 + Svelte 5 runes + TypeScript | as the request prefers. The server routes are the AI gateway, so no extra service is needed |
| Physics | none: a block grid with box collision, inside the simulation | deterministic and testable, and a block world needs nothing more |
| Storage | JSON files on the home server, with daily snapshots | simplest kind of persistence. The parent can back the files up and restore them |
| Talking characters | 3 robots: **Kopp** (builds), **Tilk** (farms), **Piilu** (explores). **Vidin** (invents) comes in M4 | Estonian names that are easy to say. "Builder Bob" is too close to *Bob the Builder*, and robots are honest about being AI |
| Animals | non-talking. Their behaviour is fixed by code | talking = robot = AI, a rule a child can understand |
| Modes | one world, not three menus: building is always on, the robots are always alive, adventures arrive as invitations | fewer menus for a six-year-old |
| Movement | **tap to walk** first. The arrow keys and a touch joystick also work. WASD or 👀 turns the camera (#26) | a six-year-old controls tapping far better than keyboard and mouse together |
| LLM | provider adapter. Default: Claude Sonnet 5.5 plans, Claude Haiku 5.5 talks and checks text | low cost (≈ $3–7 a month, see 08). Other providers plug in without touching the game code |
| Estonian voice | TartuNLP **Neurokõne** (free, 12 Estonian voices). Fixed lines are recorded ahead of time | tested on 20 Dec 2026: a short line came back in 2.6 s, too slow to make live every time |
| AI default | **off until the parent turns it on** in the parent area | the parent's research advises against children using AI alone. The parent chooses |
| Session | 15 minutes by default, set by the parent, with a gentle sunset at the end | TAI recommends 10–15 minutes at a time and at most 1 hour a day for ages 2–6 |

## Decisions only the parent can make (none of them blocks M1)

1. **AI in solo play.** The parent's earlier research (`kids/README.md`) says: "His own AI account,
   and using AI alone. Not at this age." This game puts AI in the child's hands. It keeps that AI narrow:
   robots that plan and build, not a chat friend. AI stays off by default, the parent reads every request in a log,
   and a budget caps the cost. Before M3, choose one: AI only while a parent sits nearby (recommended at first),
   AI in solo play, or no AI at all. M1 and M2 need no AI.
2. **LLM account.** An Anthropic API key in a workspace of its own with a monthly spend limit (default
   plan), or another provider. Needed at M3.
3. **Speech-to-text provider.** Chosen in task 016 after testing with recordings of the child (the parent records them).
   Voice input is optional, and everything works by tapping.
4. **Names.** The game title "Robotisaar" and the robots' names are suggestions. Rename freely.
