> Run with: Opus 5.5 / xhigh

# Robi AI game and learn and have fun

## Original Requirement

[NEVER REMOVE]

# Project: My AI World — an AI-powered creative sandbox for children

You are the lead game designer, senior game developer, AI architect and product designer.

Your mission is to PLAN, DESIGN AND BUILD a genuinely entertaining 3D sandbox game for a six-year-old child.

This is not an educational app disguised as a game. It must be a real game that a child genuinely wants to play, explore and return to.

The child loves Minecraft and Roblox. The game should capture the creativity, freedom, exploration, discovery, building and progression of those games while introducing something new: autonomous AI characters that live in the world, cooperate with each other and help the child create things.

The child speaks Estonian. All player-facing content must be in natural, child-friendly Estonian.

The parent is a software developer and can handle technical setup, but the child must be able to operate, play, build and create independently.

## 1. Core vision

Create a persistent 3D world where the child is the creator, architect, explorer and director.

The child should be able to:

- Build houses, cities, farms, amusement parks and entire worlds.
- Create and customise characters.
- Discover new locations, caves, islands and environments.
- Collect resources and objects.
- Build vehicles, machines and robots.
- Interact with autonomous AI characters.
- Give characters tasks and watch them execute those tasks.
- Invent stories and adventures.
- Create new objects and gameplay through simple natural-language instructions.
- Return to the same world and continue where they left off.

There should be no compulsory storyline or fixed way of playing.

The game should reward imagination and experimentation, not speed, reading ability or gaming experience.

## 2. Core gameplay modes

Design three connected gameplay modes.

### Creative mode

- Unlimited building resources.
- Place, move, rotate, duplicate and remove objects.
- Change colours and materials.
- Build using blocks and ready-made objects.
- Create houses, vehicles, playgrounds and machines.
- Ask AI agents to build structures from descriptions.
- Allow the child to modify everything afterwards.

### Living world mode

The world contains autonomous characters with individual personalities, memories, jobs and goals.

Examples:

- Builder Bob.
- Farmer Fred.
- Explorer Alex.
- Inventor Robo.
- Animals and other inhabitants.

Characters should:

- Move around independently.
- Have daily activities.
- Talk to the child in Estonian.
- Ask for help.
- Cooperate with each other.
- Remember relevant interactions.
- Discover and react to changes in the world.
- Suggest new projects.

They must feel alive rather than behaving like static chatbots.

### Adventure mode

- Generate small adventures based on the child's creations.
- Discover hidden locations and treasures.
- Help characters solve problems.
- Build things to overcome obstacles.
- Explore new environments.
- Allow the child to invent their own missions.

No forced combat, frightening content, punishment or frustrating game-over mechanics.

## 3. AI agent architecture

AI agents are a central game mechanic.

However, do not use expensive LLM calls for every movement or game event.

Separate the architecture into:

1. Game simulation: deterministic movement, physics, inventory, construction and world rules.
2. NPC behaviour: local state machines, goals, schedules and simple decision-making.
3. AI planning: LLM-based interpretation of instructions and generation of complex plans.
4. AI dialogue: natural Estonian conversations.
5. World generation: converting descriptions into validated game objects and structures.

Give each agent a set of explicit capabilities, for example:

- move
- build
- collect
- plant
- harvest
- explore
- talk
- create
- transport
- help

The game engine must validate and execute all actions.

Never allow an LLM to directly execute arbitrary code or manipulate the game engine.

AI agents should cooperate when appropriate and be able to complete multi-step tasks.

For example:

The child says: "Ehita mulle suur puumaja, kus on bassein ja kolm liumäge."

The AI builder:

1. Understands the request.
2. Creates a building plan.
3. Identifies the necessary objects and materials.
4. Builds the structure.
5. Shows the child the result.
6. Allows the child to modify it.

The child should also be able to stop, undo or modify AI actions.

## 4. The most important feature: child-led creation

The game must be designed for a six-year-old who cannot be expected to read long instructions, type prompts or understand complicated interfaces.

Design a dedicated child-friendly creation system.

The child must be able to:

- Tap large visual buttons.
- Select objects from illustrated categories.
- Drag and drop objects.
- Build using simple controls.
- Select an AI character and give it a task.
- Use voice commands in Estonian.
- Choose from illustrated suggestions when he doesn't know what to do.
- Experiment without worrying about making mistakes.

Include a visual command builder.

Example:

\[Builder Bob\] + \[Build\] + \[Treehouse\]

Or:

\[Inventor Robo\] + \[Create\] + \[Flying car\]

Voice input should be optional, not mandatory.

The child must never need to open a terminal, editor, developer console or configuration screen.

## 5. AI creativity and child independence

This is a critical product requirement.

The parent must not become the person who constantly builds new features for the child.

The game itself must give the child creative tools.

Build a system where the child can request new objects, characters, buildings and simple game mechanics.

Examples:

- "Ma tahan lendavat autot."
- "Tee mulle dinosauruste loomaaed."
- "Ma tahan ehitada veealuse linna."
- "Loo mulle uus robot."
- "Ma tahan, et kõik loomad oskaksid lennata."

When something is not yet supported, the game should offer a safe approximation using existing components or explain what can be created.

Do not promise arbitrary generation of complex game mechanics unless actually implemented.

Introduce an AI creation assistant with visual previews, confirmation and undo.

The child should gradually discover that he can invent things rather than only consume content made by developers.

## 6. Estonian language and user experience

All player-facing text must be in natural Estonian.

Use short sentences and simple vocabulary suitable for a six-year-old.

Examples:

- "Mida ehitame täna?"
- "Kas aitad mul maja valmis teha?"
- "Vaata, mida ma leidsin!"
- "Teeme midagi ägedat!"
- "Kuhu me järgmisena läheme?"

AI characters should speak naturally and warmly.

Avoid overly formal Estonian and machine-translated expressions.

Support spoken Estonian input and audio responses where technically practical.

Use icons, illustrations, animations and voice rather than relying on text.

Design for a child who may not yet read fluently.

## 7. Game design and visual direction

Use a colourful, attractive, polished 3D sandbox aesthetic.

Explore a voxel-inspired or stylised low-poly visual direction.

Do not copy Minecraft or Roblox assets, characters, branding or copyrighted designs.

The world should feel inviting, playful and alive.

Requirements:

- Third-person camera.
- Simple movement controls.
- Large interactive objects.
- Clear visual feedback.
- Smooth camera movement.
- Attractive environments.
- Expressive characters.
- Animated construction.
- Day/night cycle, weather and ambient sounds where appropriate.

Support mouse and keyboard initially, with touch-friendly controls considered from the beginning.

Avoid excessive menus and complex HUD elements.

## 8. Child safety and parental controls

The game is designed for a six-year-old.

Implement:

- No public chat.
- No interaction with strangers.
- No advertising.
- No purchases or in-game monetisation.
- No unrestricted internet browsing.
- No sharing of personal information.
- No external links accessible to the child.
- No unrestricted AI-generated images or external content.
- No unrestricted AI tool execution.
- Parent-controlled AI access and usage limits.
- Safe, moderated Estonian conversations.
- No frightening, sexual, violent or otherwise inappropriate content.

Do not expose API keys in the browser.

Provide a separate parent settings area.

The game should remain playable in a useful creative mode when the AI service is unavailable.

## 9. Technical architecture

First inspect the existing development environment and project repository.

Do not assume that an existing project is empty.

Preferred technology direction:

- SvelteKit.
- Svelte 5 using runes exclusively ($state, $derived, $effect, $props, $bindable).
- TypeScript.
- Three.js or Babylon.js for 3D rendering. Compare both before deciding.
- Modular game simulation independent of the UI framework.
- Persistent world storage.
- Server-side AI gateway.
- Configurable LLM provider.
- Optional speech-to-text and text-to-speech services.

Prefer a lightweight, maintainable architecture.

Do not introduce unnecessary infrastructure, microservices or dependencies.

The game must be usable locally during development.

Design an adapter architecture so different LLM providers can be used without rewriting game logic.

Keep game state and AI state separate.

Use structured, schema-validated AI responses.

## 10. Development methodology

Do not start by generating hundreds of files or building the entire game at once.

First deliver a complete development plan.

The planning phase must include:

 1. Product specification.
 2. Gameplay loops.
 3. Child onboarding and first-session experience.
 4. Technical architecture.
 5. Rendering engine comparison.
 6. AI agent architecture.
 7. Data models.
 8. Safety architecture.
 9. Development milestones.
10. Testing strategy.
11. Parent setup requirements.
12. Cost estimates for AI and other external services.

Identify technical risks and propose solutions.

Then create a working MVP as soon as possible.

## 11. MVP requirements

The first playable version must include:

- One small persistent 3D world.
- Third-person character movement.
- A simple building system.
- At least 20 interactive objects.
- Several customisable objects.
- Three autonomous AI characters with different roles.
- Basic Estonian dialogue.
- Task assignment to AI agents.
- AI-assisted construction of simple structures.
- Save and restore world state.
- A child-friendly onboarding experience.
- A parent settings area.

The first experience should be enjoyable even without AI.

AI should make an already fun game more interesting, not compensate for boring gameplay.

## 12. First-session experience

Design the first five minutes very carefully.

The child opens the game and immediately sees an attractive, welcoming world.

An animated character greets him in Estonian.

The character introduces only one or two controls at a time.

The child is invited to build something.

He can choose between a few illustrated possibilities or invent something himself.

An AI character offers to help.

The child sees something he created come to life.

Do not start with a tutorial full of text, registration screens or technical settings.

Parent setup must be completed separately before the child starts playing.

## 13. Success criteria

The project is successful when:

- A six-year-old can start playing independently.
- The child can create things without parental technical assistance.
- The game is fun without adult supervision.
- AI agents perform visible and meaningful actions.
- The child can invent new projects and direct agents.
- The world persists between sessions.
- The child wants to return and continue building.
- The game encourages imagination, curiosity, experimentation and problem-solving.

## 14. Your first deliverable

Before writing implementation code, produce:

A. A concise product vision.

B. A detailed MVP specification.

C. A technical architecture with justified technology choices.

D. A complete child onboarding flow.

E. A parent setup checklist.

F. A development roadmap divided into playable milestones.

G. A clear list of what the parent must configure and what the child can subsequently do independently.

H. An initial project structure.

I. An estimated development and operating cost.

After presenting the plan, identify any genuinely blocking decisions. Do not ask unnecessary questions where reasonable defaults can be chosen.

Once the plan is approved, implement the first playable milestone.

Work incrementally. Run the application, test actual interactions and verify that the game works before declaring a milestone complete.

Remember: the primary customer is a six-year-old child, not the parent who develops the software.

Build something the child will love playing and creating in.

\--

NOTE: plan properly and create followup todo tasks. This above is just initial idea from AI agent I like ost but see also: kasparpalgi/job/kids folder what was planned there before creating the final plan and creating followup todo tasks to start building it

_From Kanban card `d68b8911-65e8-40c5-8a3c-bf82d39625e5`, moved to the agent list._

_GitHub issue #1 — end the commit subject with `(#1)`._

## Results

**Summary** — The plan the request asks for in §10 and §14 (A–I) is in `doc/plan/` (9 files, each under 200 lines).
It also uses the family's earlier research in `kasparpalgi/job/kids` (`README.md`, `kid-mode.md`): the robots'
safety rules come from `kid-mode.md`, and the screen-time limits and the "don't let him use AI alone" warning come from `README.md`. Work is split
into **16 follow-up files, `002`–`017`**. They have no suffix, so they wait in the Backlog. Released in order,
they build M1 (block island, no AI), M2 (robots wake up, no AI) and M3 (AI: the MVP). `017` re-plans
M4–M6 (inventing, adventures, a living island) after watching the child play. No game code was written,
because §14 asks for the plan first.

The plan in short:
- **The game:** *Robotisaar* (working title). One persistent 64 × 64 block island. Tap to walk. Blocks and 27 interactive
  objects. Three robots: Kopp builds, Tilk farms, Piilu explores. The picture command builder is
  [robot] + [job] + [thing], and builds get a preview, ✔, ✋ stop and one-step ↶ undo. A five-minute first session in Estonian,
  with one control at a time. A gentle sunset ends each session.
- **Tech:** SvelteKit 3.5 + Svelte 5 runes + TS. **three.js** chosen over Babylon.js: 132 KB vs 372 KB gzipped for
  the same scene, measured. A pure-TS simulation that only changes through commands, so AI plans are data that
  the game validates. JSON files on a home server. An LLM adapter: Sonnet 5.5 plans, Haiku 5.5 talks and checks.
  TartuNLP Neurokõne for the Estonian voices.
- **Safety:** 5 layers around every LLM call, a parent area behind a PIN with an AI log, budgets and snapshots. No chat,
  shop, links or strangers. Robots openly say they are robots and never ask the child to come back.
- **Cost:** about **$3–7 a month** with AI on (prices checked 20 Dec 2026), $0 with AI off. About 10–12 parent hours to
  reach the MVP.

**Decisions for the parent** (none blocks M1 or M2; details in `doc/plan/README.md`):
1. AI in solo play: off, only with a parent nearby (the recommended start), or solo. Your own research advised against a child
   using AI alone at this age, so the game ships with AI off.
2. An Anthropic API key in its own workspace with a spend limit, before M3.
3. The speech-to-text provider, chosen in `016` after recording 10 short wishes by the child.
4. Names: "Robotisaar", Kopp, Tilk, Piilu and Vidin are suggestions. I replaced "Builder Bob" because it is too close to *Bob the Builder*.

**Files changed**
- Created: `doc/plan/{README,01-product,02-child-experience,03-architecture,04-ai-agents,05-data-models,06-safety,07-roadmap,08-parent-and-costs}.md`
- Created (Backlog follow-ups): `doc/todo/002-scaffoldSvelteKitThree.md`, `003-simulationCore.md`, `004-movementAndCamera.md`,
  `005-blockBuilding.md`, `006-objectCatalogue.md`, `007-worldSaveAndSnapshots.md`, `008-parentArea.md`,
  `009-estonianVoiceLines.md`, `010-robotsAndBuilds.md`, `011-livingIsland.md`, `012-visualCommandBuilder.md`,
  `013-onboardingAndSessionEnd.md`, `014-aiGateway.md`, `015-aiBuildingAndTalking.md`, `016-voiceInput.md`, `017-planM4toM6.md`
- Modified: `CLAUDE.md` (the project description and planned stack, which were placeholders)
- Renamed: this file → `001-robiAiGameAnd-DONE.md`

**Verification**
- Facts checked on 20 Dec 2026 rather than written from memory: package versions (`npm view`); Claude prices (platform docs);
  Anthropic's guidelines for minors (support article 9307344); Azure Speech prices and free tier; UT HPC `whisper-large-v3-turbo-et`.
- Neurokõne TTS tested live: `POST api.tartunlp.ai/text-to-speech/v2` returned "Tere! Mida ehitame täna?" as a WAV in 2.6 s. It lists 12 Estonian voices.
- Engine sizes measured: the same 4,096-box scene bundled with esbuild came to three.js 0.187 = 529 KB / **132 KB gzipped**, Babylon.js 9.40 = 1,595 KB / **372 KB gzipped**.
- A script checked the docs: all 16 follow-ups match the runner's follow-up filename pattern (`followup.js`), all have a valid
  `> Run with:` line and acceptance criteria, none copies the Kanban card line, and every link to `doc/plan/` resolves. 0 problems.
- Not run: `npm run check` / tests / prettier. There is no `package.json` yet (task 002 creates it), and this change is Markdown only.

**Deviations**
- No implementation slice: §14 says to plan before writing code, and the note asks for the plan and follow-up tasks.
- The robots are renamed from the request's examples, and only robots talk (animals don't), so the game is honest about what is AI.
- M4–M6 are kept as one re-planning task (`017`) rather than detailed tasks now, so the child's playtests decide them.
- No `package.json` version bump, because there is no `package.json` yet. Task 002 creates it at 0.1.0.
