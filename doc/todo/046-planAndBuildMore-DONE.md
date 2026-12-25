> Run with: Opus 5.6 / xhigh
> Machine: karel

# Plan and build more cool stuff

## Original Requirement

[NEVER REMOVE]

Like my son plays now with friend. But not the same - rather cooler stuff into existing game.

**Super Bear Adventure** is a 3D adventure game where two friends play together as bears.

### **🐻 What's the goal?**

- Explore different worlds and discover secret places.

- Rescue your bear friends who have been turned into enemies by purple honey.

- Fight enemies and bosses.

- Collect coins, stars and other treasures.

- Unlock new characters, outfits and abilities.

- Drive vehicles and solve little challenges.

### **👬 What do they do together online?**

- Explore and complete adventures together (up to 4 players).

- Help each other defeat enemies.

- Find hidden treasures and secret locations.

- Ride vehicles together.

### **🏆 Is there competition?**

Yes, but the main adventure is cooperative, not competitive.

There are also competitive activities:

- **Infection:** chase each other and infect other players (like tag).

- **Soccer:** compete to score goals.

- **Rock-paper-scissors:** challenge each other.

- **Super Bear Fighters:** fighting mini-game.

_From Kanban card `1251e34f-6b96-4bdc-a22a-be023b85434d`, moved to the agent list._

_GitHub issue #46 — end the commit subject with `(#46)`._

## Results

**Summary**

*Built:* 🫐 **Moosiseiklus** (the jam adventure), on the 🏆 card, for one or for everybody on the island at the same time.

1. It rains purple jam, and four animals (one more with a friend) hide on the island, covered in it. A tap on one, or 💦 for the nearest: the avatar runs there and washes it.
   A clean animal runs along behind the one who washed it.
2. Then the Jam King hops in. A ring shows where he will land. Who stays in it is covered in jam and slow for four seconds, or until a friend washes them.
3. Out of him comes a bear. The animals live on the island from then on, and the stars found on the way open six hats (🎩 on the same card).

Nobody can lose, there is no clock, and nobody is hurt: it is washing, not fighting. The rest of the island goes on meanwhile, so one can also just build.
From the list in the request it has: exploring, rescuing friends from the purple stuff, a boss, stars, outfits, and helping each other.

*Planned:* `doc/plan/12-adventures.md` maps every idea of the request to this game, with an order. Each of the rest is a card in the Backlog:
`047` a friend from another home on the same island (**your decision:** it lets the guest link into the child's island), `048` soccer, `049` tag, `050` riding together,
`051` a second island with secret places, `052` rock-paper-scissors. The fighting game was left out on purpose (06).

**Who can play it together now:** the family's computers (the family link). A guest can play it only alone, on their own page, until `047`.

**Files changed**

- Created: `src/lib/sim/quest/` (6 and a test), `src/lib/render/quest/` (8 and a test), `src/lib/input/questTool.ts`, `src/lib/ui/{QuestHud,QuestPrize,HatCard,HatButton}.svelte`,
  `tests/e2e/{quest,quest-together}.e2e.ts`, 24 recordings in `static/voice/`, `doc/plan/12-adventures.md`, `doc/todo/047`–`052`
- Modified: `src/lib/sim/{animals,players,rules,serialize,tick,world,robots/walk}.ts`, `src/lib/shared/{save,orders}.ts`, `src/lib/render/{animals,avatar,marks,picking,scene,thumbnails}.ts`,
  `src/lib/render/sea/{drops,parts}.ts`, `src/lib/{game.svelte,play}.ts`, `src/lib/audio/sfx.ts`, `src/lib/i18n/`, `src/lib/input/{letterTool,raceTool,taps}.ts`,
  `src/lib/ui/{ChallengeCard,Hand,Newer}.svelte`, `src/routes/+page.svelte`, `playwright.config.ts`, `CLAUDE.md`, `doc/plan/`, `package.json`, `package-lock.json` (0.37.0)

**Verification**

- `npm run check`: 0 errors. `npm test`: 1240 passed (1200 before). `npm run test:coverage`: 99.5 % of the lines in `src/lib/sim/`.
- The simulation is played through in tests: with 💦 alone, with two (faster), an animal that is walled in, a race in the middle, and three computers with the same hash, one of which comes in the middle.
- Browser tests (`E2E_GPU=1` on Karel, Node 26): 91 of 92 passed. New ones: a whole round with taps and 💦, a phone (844 × 390), and two computers that wash on the same island.
- The one that failed, `objects.e2e.ts` › mänguväljak, is not from this change: repeated 12 times, it failed once with it and twice on the commit before it, the same way each time. It is `053`.
- Looked at in pictures (`test-results/quest/`): the card, the search, the king, the prize, the hats, and a phone. Changed after that: the strip and the hats on a phone, 💦 glows and no longer grows, and the king has twice the jam.
- Measured: a round is 49–113 s for one who only presses 💦, 39–55 s for two. 32.7 frames a second with seven friends on the island, 32.5 without.
- The build starts on Karel's Node 22.
- Not tried: the child itself, and a real tablet.

**Deviations**

- The task had no list of what to build, so I chose. One adventure for everybody at once, instead of many small games, and the rest as cards.
- `playwright.config.ts`: the tests no longer use the keys in this machine's `.env`. On Karel the gate shut them out, and a test could have made a real issue on GitHub.
