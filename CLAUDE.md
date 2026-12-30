## Project Configuration

### About Project

ROBI MÄNGUD (was Robotisaar, working title): a 3D block-island sandbox in Estonian for a six-year-old, where
robots build, farm and explore on the child's orders, and AI only plans and talks. The plan is in
`doc/plan/` (start with `README.md`). Player-facing text is Estonian and kid-friendly (`doc/plan/02-child-experience.md`).

- **Repo**: kasparpalgi/robi
- **Stack**: SvelteKit 3.5 + Svelte 5 runes + TypeScript 7, three.js 0.187, Vitest 5 + Playwright 1.66,
  `adapter-node`, zod 4 (schemas in `src/lib/shared/`). JSON files in `data/` (git-ignored) for storage. The AI gateway goes in `src/lib/server/ai/`.
- **SvelteKit 3**: no `svelte.config.js`. Kit options go in `sveltekit({...})` in `vite.config.ts`. Import
  `#lib/…` with the file extension (`#lib/render/scene.ts`), not `$lib`. Use `$app/env`, not `$app/environment`.
- **Commands**: `npm run dev` (port 5173) · `npm run build` then `npm start` (port 3000, `PORT` overrides) ·
  `npm run check` (svelte-check on TS 7) · `npm test` (Vitest: `src/**/*.test.ts`, `tests/*.test.ts`) ·
  `npm run test:coverage` (fails under 90 % lines in `src/lib/sim/`) ·
  `npm run test:e2e` (Playwright in `tests/e2e/`, on the installed Chrome or Chromium with SwiftShader WebGL, against a production build on port 4173;
  `E2E_GPU=1` uses the graphics card and takes about 5 minutes) · `npm run eval:ai` (the live AI eval: about 60 wishes
  and talk lines through the real gateway, on this machine's Claude subscription; `-- --key` uses the key in `.env`, ~$0.12).
- **Voices**: every Estonian string lives in `src/lib/i18n/` and has a recording in `static/voice/`. After adding or
  changing one, run `npm run voices` (needs ffmpeg and the internet; records only what changed), or `npm test` fails.
  A button says its name when it has `data-say="<voice id>"`. A robot speaks with `voice.say('kopp.done1')`.
- **Music** (`audio/music.ts`, `ui/Music.svelte`): one of the three songs in `static/` plays once while `WhoPlays` or `AvatarPicker` is up, the next one the next time
  (the turn is in `localStorage`). Where the browser allows no sound before a tap, a 🎵 waits for one.
- **Rule**: `src/lib/sim/` is pure TypeScript (no three, svelte or DOM). `tests/sim-purity.test.ts` fails on any
  `three`, `svelte` or `$app/*` import there. The world changes only through sim commands,
  and an AI plan is data that the simulation validates (`doc/plan/04-ai-agents.md`).
- **Game page**: `routes/+page.svelte` only lays out the UI. `lib/session.ts` starts and ends a session (time limit, world, avatar
  picker), `lib/play.ts` is the running game (frame loop, tools), `input/taps.ts` is what a tap does, and `lib/testHooks.ts` is `window.robi`.
- **Profiles** (`shared/profile.ts`, `data/profiles.json`): one for each child: a face, a colour and a `name` (given at `/vanem`, shown under the face in `WhoPlays` and over the avatar: `lib/names.ts`, `render/nameTag.ts`; never to a guest, the AI or the save), and its `session`, `usage`, `reading`, `raceLevel`, `challenge` (stars) and `garage` (the rally car).
  `learning.json` is by the same id. `settings.json` holds only what is for everybody. With two or more, `ui/WhoPlays.svelte` asks first (`chosen()` in `session.ts`). The page tells the server
  with `tell(who, …)` (`play-clock.ts`). `world.challenge` is the page's own, not in the save or the shared world. The parent's side: `vanem/ChildPanel.svelte` (`?laps=<id>`).
- **Players** (`sim/players.ts`): `world.players` by id, `p1` (`P1`) is the child whose island it is. `apply(world, cmd, group, by)` says who gives a command.
  On the page use `act(world, cmd, done)` and `myPlayer(world)` from `lib/me.ts`, never `apply`. In `sim/`: `playerOf` for the one who asked, `nearestPlayer` for a robot
  that looks for the child, `anyone` for whether a place is free. In a race only the commands of those who run work (`race.by`, and `mate`: only steering). The intro is `p1`'s.
- **Mine and yours**: each player has their own ↶ (`UndoEntry.by`), and a robot's job is for the one who ordered it (`Job.by`; ✋ stops only those
  while somebody else is there). Every write of a command leaves a mark (`sim/marks.ts`): ↶ puts back only what nobody has written since, and removing
  what another one built the same game day returns `asking` and puts a question in `world.ask` (`sim/ask.ts`, `ui/AskCard.svelte`, command `answer`).
  So a rule writes blocks and objects only through `Edit`.
- **Living layer**: `wake(world)` (`sim/life.ts`) turns on the robots' schedules, animals and treasures. A `?test` page
  stays still unless the address also has `life`. Robot lines nobody asked for go through `chat()` (one a minute).
- **Two at one computer** (`lib/pair.ts`, `doc/plan/10-together.md`): 👥 (or A on a second controller) brings a second player, `mateOf(me)` = this page's id + `b`, with the command `pair`.
  The child keeps the arrow keys and Space, the grown-up always has WASD, Q (jump) and E. ✋ (E, Enter, X on a controller) is `input/action.ts`: kick, chase, wash, or a tap on the nearest thing.
  Xbox controllers (`input/pads.ts`): the first is the child's, the second the grown-up's. `act(…, true)` gives a command as the second one, also on a shared island (`Ask.mate`).
  The camera shows both, and neither walks further than `LEASH` away. Not for guests.
  In a race the second one is `Side.who: 'mate'` in lane 1 (`startRace` with `mate`: how much they need), and `view.rival` is `mate` as long as two play. No stars are won, and who loses twice needs less (`input/handicap.ts`).
  Who is in a lane: `runnerIn`, `playerIn` and `roleOf` (`races/types.ts`). In boats and cars the camera shows both and does not turn round (`both()` in `render/sea/ride.ts`).
- **Controls**: tap or arrow keys walk, WASD turns the camera (`input/keys.ts`) while one plays alone. A mouse drag turns it only while 👀 (`view.look`)
  is on, and otherwise every mouse press is a tap. A finger always drags. `camera.face()` turns it to what an intro step is about.
  With no other way a tap also walks off an edge (`sim/down.ts`: a child on foot only, not robots, cars, races or the field), but never into a hole.
- **Intro**: a new world plays the first five minutes (`sim/onboarding.ts`, saved as `world.intro`): the avatar picker, then
  one step at a time, each showing only the controls it has unlocked (`shown()` in `game.svelte.ts`). A `?test` page plays
  it only when the address has `intro`. The session ends with a sunset, the robots going home and pictures (`sim/diary.ts`).
- **Orders**: the command builder offers what `MENU` in `sim/robots/menu.ts` lists, so a new job or thing goes there. "Aita" (`sim/robots/help.ts`) shows only while there is
  a build to help with: a running one, or the one ✋ left half done (`world.halted`). `closePanels()`
  (`game.svelte.ts`) shuts every panel. A build waits in `view.placing` until the child has chosen its spot (`input/orderTool.ts`).
- **Robot school**: 🃏 in the command builder (`input/rowTool.ts`, `ui/RowCard.svelte`) lays 3–5 cards from `MENU`, and `startRow` makes one robot do them
  (`sim/robots/row.ts`, `world.row`, not saved). `tickRow` turns each card into a job when its turn comes. A new "kui" card goes in `CONDITIONS`.
  Every fourth letter question is Piilu's mistake (`shared/slip.ts`, only learnt letters). On a `?test` page `robi.askLetter(true)` asks it at once.
- **How the island looks** (`render/`): only drawn, never in `sim/`. `meadow.ts` + `plants.ts`: grass, flowers and pebbles, gone where something is built, stands or is played. `blockLooks.ts`: what blocks are made of; the lake and the sea share
  `sea/water.ts`. `avatarBody.ts`: clothes, backpack and tail (`avatar.ts` moves them). `steps.ts`: puffs under feet, dust and wakes. `stands.ts` + `crowd.ts`: flags and animals round a race on the meadow. A body of many parts is one mesh with `melt()`.
  Karel (Intel HD 530) has to keep 45 pictures a second at 1280 × 800: count triangles before adding to every block.
- **Races**: 🏆 (`input/raceTool.ts`) shows a card with every race and its stars. Each is a `RaceGame` in `sim/races/` (tower: jumping,
  against Kopp; carrots: steering, Tilk; chest: timing, Piilu; boat: dodging, Piilu; rally: driving, Kopp). `sim/race.ts` runs them all on a course (`sim/course.ts`) laid over the island.
  All the rest waits: `apply` refuses every command not in `inRace`. `world.race.before` is the island without it: saves write that, and
  `endRace` puts it back. The parent sets the stars for each child at `/vanem` (`raceLevel`). What they mean, and how it gets easier after losses: `sim/challenge.ts`.
  A new race: `RaceKind` in `shared/save.ts`, a file in `sim/races/`, its `LEVELS`, `won` in `raceTool.ts`, `HOW` in `ChallengeCard.svelte`, a picture (`render/racePicture.ts`) and the robot's four lines (`RaceGame.lines`).
  In the boat race (`races/boat.ts`, `render/boat.ts`) the runners sit in speedboats (`RaceGame.boat`), and Jassu, the family's Rottweiler, swims after them (`race.dog`).
  Its sea, islands, wakes, fireworks and riding camera are only drawn (`render/sea/`): meanwhile the island is hidden (`chunks.only`), and a tap goes to water in the child's lane (`pickSea`).
  The rally (`races/rally.ts`, against Kopp) is the same with cars (`RaceGame.car`): six gates are a lap, soft ground slows (on ice a car slides: `slide`), arrows push, the hump throws a car up, and cones fly (`pace`, event `raceTrick`).
  Its roads are data (`races/roads.ts`: forest, snow, desert): the rules and `render/rally/` (its colours and plants: `looks.ts`) both read them. A new road: `RoadKind`, `ROADS`, `LOOKS`, `et.roads`, an icon in `GarageCard.svelte`, and nothing may stand in the middle. 📯 is the jump of a car.
  The garage (`shared/garage.ts`, `input/garageTool.ts`, `ui/GarageCard.svelte`) comes before the start, also after ✔ to a friend: car, colour, road, and 👻 the child's own best run (`races/run.ts`). `world.garage` is the page's own like `world.challenge`, and is kept in the profile. All cars drive the same (`render/rally/bodies.ts`), and stars open some (`STARS`). What a runner sits in is `render/vehicle.ts`. `rideOf(game)` asks for either: no island is drawn, and the camera rides along (`sea/ride.ts`).
- **🫐 Moosiseiklus** (`sim/quest/`, `doc/plan/12-adventures.md`): on the 🏆 card. An adventure on the living, shared island: wash the animals that are in jam (`wash`, 💦 or a tap),
  then the Jam King, and pick up stars that open hats (`wear`, 🎩). It is not "aside": the rest of the island goes on, and `world.quest` is run by every page. It is not saved, only
  `world.album` (friends, stars, rounds) and `Player.hat`. Nobody loses and there is no clock. The page: `input/questTool.ts`, `ui/QuestHud.svelte`, `render/quest/`. A race pauses it.
- **⚽ Jalgpall** (`sim/match/`): on the 🏆 card. Everybody on the island plays, and robots take the free places. The field lies over the shared island (`world.match`), so every page has the same ball, but the
  island waits as in a race: `apply` refuses every command not in `inMatch`, saves write the island `without` it, and `goOn` puts everything back (`sim/laid.ts`, for tag too). `laid(world)` (`sim/aside.ts`) asks for football or tag, `pausedBy(world)` for a race and "Loe ja leia" as well.
  A tap on the ball or ⚽ is the command `kick`: the player runs there and kicks at the goal. The own avatar is not drawn ahead here (`ahead.ts`). The page: `input/matchTool.ts`, `ui/MatchHud.svelte`, `render/match/`.
- **🫐 Kull** (`sim/tag/`): tag, on the 🏆 card. Who is in jam (`Mate.jam`, `inJam`) chases, who is touched chases too, and the last clean one begins the next round in jam. On the football field with hedges, laid over the
  shared island in the same way (`world.tag`). Command `chase`: runs after somebody clean. The page of the one who begins sends the robots' pace (`tagPace` in `challenge.ts`, by the stars and the losses in `challenge.tag`).
  The page: `input/tagTool.ts`, `ui/TagHud.svelte`, `render/tag/`.
- **⛵ Saladuste saar** (`sim/voyage/`): by ship to a second island, on the 🏆 card. It is laid over the whole shared island (`world.voyage`), so home waits and comes back with the same hash, and saves write home. `onField(world)` asks for football or tag only.
  The island is made from numbers in `isle.ts` (the same for everybody): snow (blocks 54–56), and `SECRETS`: the cave behind the waterfall, the hollow tree, under the bridge. Walking into one finds it. What is found is kept at once in `world.album`:
  the snowman for 🎠 (`things`, `stillHidden` in `treasure.ts`), the owl (`friends`) and stars. Nobody can lose, and there is no clock. Piilu shows the way after 25 seconds without a find, a block or a ride (`guide.ts`). Commands: `startVoyage`, `leaveVoyage` (⛵🏠 or a tap on the ship, only by who began it), `sled`.
  One builds there as at home (not the robots). `world.isle` keeps it beside home, only as what differs from `isle.ts` (`built.ts`), and `voyage.past` has home's ↶, marks and question meanwhile. So a change in `isle.ts` moves the ground under what the children have built.
  Nobody can shut a secret place: `kept` columns stay as they are, and `apply` takes back what closes the last way (`waysOpen` in `ways.ts`, reason `kept`). `helpOut` lifts out whoever is shut in. 🛷 (`sled.ts`) goes down `RUN` (`line.ts`, `run.ts`).
  The page: `input/voyageTool.ts`, `ui/VoyageHud.svelte`, `render/voyage/`. A panel or tool that has to wait for football, tag and this asks `islandWaits()`. Animals to draw or tap: `animalsHere(world)`.
- **🚗 Cars and boats** (`sim/drive/`): a tap on one (`seats` in the catalogue; a boat has to be on water) gets in: at the wheel (`Player.seat`), or beside the one who drives. While somebody is in it there is a `Trip` (`world.trips`, not saved),
  and the object itself follows it to the last spot where it fits (`trip.ts`), so a save, a tap and a bump find it. The driver's own `steer` and `path` drive it, and it waits for people. A tap's way (`wayTo` in `seats.ts`) goes round the water and whoever stands there, for what stops the car must not be on its way. When nobody is awake at the wheel it stops, and whoever sits beside walks off, or takes the wheel with a tap.
  Commands: `tapObject`, `sit` (only beside: all that a guest may do) and `getOut` (🚪). In 🫐 the one beside has the water (`hose` in `quest/wash.ts`). Ramp, cones and puddle: `tricks.ts`, built by Kopp. The page: `input/rideTool.ts`, `ui/RideHud.svelte`, `render/rides.ts`.
- **"Loe ja leia"** (`doc/plan/10-together.md`): on the 🏆 card while somebody else is there. One reads a word, the other taps the thing among 3–5, and they change after each of six words.
  The server deals and judges (`server/find.ts`, words: `shared/find.ts`): never send the finder the word, or the reader the things. The page: `input/findTool.ts`, `ui/FindHud.svelte`, `sim/find.ts` (`world.find`).
  A race and this are played "aside" (`sim/aside.ts`): only on this page, while the island waits, and `before` puts it back. Ask `aside(world)` where both count.
- **✊✋✌️ Kivi, paber, käärid** (`shared/hands.ts`, the judge): on the 🏆 card, against Piilu (the page judges: no network) or a friend (`Match.duel` in `server/together.ts` judges: never tell a page anything
  of the other's choice before both are in). Not in `sim/` and not "aside": a card over the island, which goes on. The page: `view.hands`, `input/handsTool.ts`, `ui/HandsHud.svelte`.
- **Two computers** (`lib/together.ts` ↔ `/api/together`, server-sent events + POST ↔ `server/together.ts`, in memory): the first page on an island is its `owner` and saves it,
  the family's others are `joined` and play on it too, and a guest is a `visitor` (`view.visitor`): it looks and races, and saves nothing (until the child lets it in, below). When the owner goes, one that has joined gets the
  island at once. The server refuses a save (409) from a page that no longer `holds` the island, and keeps it as a copy when nobody else has it all. Against a friend (`view.rival`) each computer runs the race with its own player in
  lane 0, tells 10 times a second where it is (`friendAt`), and the server says who won. Messages: `shared/together.ts`. A `?test` page joins only with `together` (as a guest: `&visit`).
  An invitation reaches every page on the server, so e2e tests that ask somebody belong to the project `two` in `playwright.config.ts`.
- **A shared island** (`lib/shared-island.ts`, `lib/asks.ts` ↔ `server/turns.ts`): every page runs the whole simulation, and the server only puts the commands in order and names the ticks ("turns", 10 a second).
  So `act(world, cmd, done)` answers later there: put what comes after a command in `done`, never after the call. A page alone on its island gets no turns, and `done` is called at once.
  Whatever changes the world has to be a command, also in `shared/orders.ts`, or the two islands differ (then the joined page gets the whole world again within 10 seconds: `sim/whole.ts`).
  In `sim/`, use `hypot()` and no other `Math` that may differ between browsers. A race runs only on the page of its runner. The own avatar is drawn ahead of the answer (`lib/ahead.ts`, `meDrawn`).
- **A guest on the island** (`server/door.ts`, `input/doorTool.ts`, `ui/DoorCard.svelte`): with the parent's switch at `/vanem` › Kõigile (`settings.guestsPlay`, off by default) a guest has 👋, and ✔ of the child makes its
  role `playing`: it gets the turns, up to four on the island. `view.visitor` stays true, and `view.door` is 'in'. The server takes only `DOES` in `door.ts` from it, so a new command is closed to guests until it is there. A guest never
  gives the world, saves or gets the island, is never `p1`, and goes back to looking when the last of the family leaves.
- **Who gets in** (`server/gate.ts`): with `FAMILY_KEY` in `.env` (on Karel, which is on the open internet), only a device that has opened `/tere/<key>`. A guest
  reaches only what `guestMay` lists: a new route is closed to guests until it is there. The links are at `/vanem` › Kutsu mängima, also on the MateBook
  (`FAMILY_LINK`, `GUEST_LINK` in its `.env`). The island on Karel is the one to play on: the MateBook's is a copy of its own, and they do not merge.
- **Wishes**: free words go to `input/wish.ts` → `/api/ai/plan` (a build) or `/api/ai/talk` (a line) → the preview (`view.wish`)
  → ✔ → one build job, one ↶. Layout: `sim/robots/planToJobs.ts`, place: `findPlanSite`. A parent can type one at `/vanem`.
  The AI answers through `claude -p` (provider `claude-code`, the default) or an API key. A `?test` page has the AI on only
  with `ai` in the address; e2e uses the fake `claude` in `tests/fixtures/bin/`.
- **🛠️ Changing the game** (`input/makerTool.ts`, `ui/MakerCard.svelte` → `/api/maker` → `server/maker.ts`): an older child (`Profile.maker`, ticked at `/vanem`) talks with
  Kopp (`ai/prompts/maker.ts`), and ✔ makes the offered task an issue and a `doc/todo/NNN-slug-TODO.md` on `main` (`server/github.ts`, `MAKER_REPO` in `.env`). On Karel
  `scripts/update.sh` brings `main` to the game every two minutes, and `ui/Newer.svelte` reloads that child's page. On a `?test` page: `maker` in the address.
- **Learning to read** (`doc/plan/09-reading.md`): `view.reading`, the parent's switch (a `?test` page: `reading` in the address). `ui/Reader.svelte` makes
  text big capitals and spells out the word under the mouse: `data-read`, or `data-say` when a button has no `data-read`. Letter sounds are cut out of
  syllables in `i18n/letters.ts`; every letter of a short word needs one.
  Now and then Kopp asks "Kus on see täht?" (`input/letterTool.ts`: at most every 3 minutes, only in quiet free play). What is learnt is in
  `data/learning.json` (rules: `shared/learning.ts`, by child and letter, not in the world), and `/vanem` shows it. On a `?test` page `robi.askLetter()` asks at once.
- **Writing** (`shared/writing.ts`, `input/writeTool.ts`, `ui/WritingCard.svelte`): opens when every letter has been right twice (`canWrite`). Then every other
  question is a word, and ⌨️ is beside 💡. A written word goes through `hearOrder()`, or its object lands. The child taps letters in the order A, B, D; the real
  keyboard joins after four right of each (`canType`). While `view.writing` is set, no key walks. A new object or blueprint with a short name becomes a word by itself.
- **Voice input**: 🎤 (`ui/TalkButton.svelte`) → `/api/stt` (`server/speech/stt.ts`, never stores sound) → `hearOrder()` in
  `sim/robots/hear.ts` (fuzzy, no AI) → the command builder shows the order, and ✔ starts it. What it can't make an order of
  is a wish. The child records test wishes (`et.wishes`) at `/vanem/haal`, one step each: "Salvesta"
  says "Robi, ütle nüüd!" and `listenForWords()` (`input/mic.ts`) stops by itself when the child has finished.
  `npm run eval:stt` compares the providers on them. The e2e microphone is `tests/fixtures/speech/tower.wav`. Browsers
  allow a microphone only on localhost or https.
- **Secrets**: keys are listed in `.env.example`. The real `.env` is never committed.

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
