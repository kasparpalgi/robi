# 08 — Parent setup, who does what, and costs

## E. Parent setup checklist (once, about 1–2 hours, before the child plays)

**For M1–M2 (no AI, no keys):**

- [ ] A home machine that stays on while the child plays (the family laptop is fine). Node 26.
- [ ] `git clone` the repo → `npm install` → `npm run build` → `npm start` (port 3000). Optionally a
      systemd user service so it starts at boot. The task that adds it (008) writes the unit file.
- [ ] Open `http://<machine>:3000/vanem` → set the **PIN** → check the session length (default 15 min).
- [ ] **The child's screen:** a big screen. Chrome in kiosk mode, `chrome --kiosk http://<machine>:3000`, as
      a desktop icon. Better still, a separate OS user for the child, with only that icon.
- [ ] Read the ~300 fixed robot lines once (`npm run voices -- --list`) and mark any that sound
      wrong. Task 009 records them.
- [ ] Play the first five minutes yourself, then **sit next to the child for the first session**,
      as `kids/README.md` advises.

**For M3 (AI), only if you choose to turn it on (README, decision 1):**

- [ ] **On the Claude subscription (the default, no extra cost):** install Claude Code on the server machine, run
      `claude` once and sign in, as the same user that runs the game. Only for your own family.
- [ ] **Or with an API key** (needed when others play over the internet): Claude Console → a new **workspace**
      "robotisaar" → an API key → a **monthly spend limit** (for example $10). Put it in `.env` on the server:
      `ANTHROPIC_API_KEY=…`. Never put it in the browser or in git (`.env` is git-ignored).
- [ ] Parent area → AI: choose who answers ("Kes vastab"), "with a parent nearby" or "solo", the daily call cap and
      the monthly budget. Settings saved before version 0.16 keep the API key until you change it there.
- [ ] Run `npm run eval:ai` once and read the answers (about 2 minutes; free on the subscription, about $0.12 with
      `-- --key`).
- [ ] No microphone? Type the child's wish at `/vanem` → "Kirjuta lapse soov robotile", and it plays in the game.
- [ ] Neurokõne: write a short note to `ping@tartunlp.ai` saying that a family game uses the public API, as
      they ask on neurokone.ee/api (courtesy, not required).
- [ ] Voice input (optional): put the key of at least one service in `.env` (Azure Speech on the free F0 tier, OpenAI
      or UT HPC; `.env.example` has the names) and restart. At `/vanem/haal` the child records 10 short wishes, one step
      each: you tell the child what to say and press "Salvesta", the game says "Robi, ütle nüüd!" and waits for the child. Then
      "Võrdle teenuseid" shows which service understands them best. Choose it at `/vanem` → Häälega rääkimine.
- [ ] The microphone works only on `http://localhost:3000` (the server's own screen) or over https. For another
      computer, put https in front of the game (`scripts/README.md` › On Karel), or start its kiosk Chrome with
      `--unsafely-treat-insecure-origin-as-secure=http://<machine>:3000 --user-data-dir=<folder>`.

### The data folder: starting again, or moving to another machine

`data/` holds everything the game remembers: `worlds/`, `settings.json` (PIN, AI and voice choices),
`profiles.json` (each child's face, times and stars), `learning.json` (letters), `logs/`,
`stt-samples/` (the child's recordings) and `tts-cache/`. It is not in git, so each machine has its own.

First stop the game (`systemctl --user stop robotisaar`, or Ctrl+C) and close its browser tabs: an open game saves
its island again.

- **A new island, same PIN and settings:** delete `data/worlds/`. The next start plays the first five minutes.
- **Everything from zero:** delete `data/`. The next visit to `/vanem` asks for a new PIN.
- **Continue on another machine:** copy the whole `data/` into the repo folder there, for example
  `rsync -a --delete data/ mac:Documents/GitHub/robi/data/` (`--delete` replaces
  what is there), and copy `.env` too. Use the same version of the game on both, and play on only one of them: two
  copies do not merge.

## G. What the parent sets up vs. what the child does alone

| Parent (once, or now and then) | Child (alone, every session) |
| --- | --- |
| installs the server, keys and kiosk icon | opens the game with one tap: no sign-in, no menus |
| sets the PIN, session length, AI mode, budget | walks, builds, colours, moves, copies and removes things |
| reads the AI log now and then | gives jobs to Kopp, Tilk and Piilu by tapping pictures |
| restores a snapshot if a world is ruined | asks for new things by voice (if on) or by the 💡 idea cards |
| gives "+5 min" on a special day | finds treasures, helps the robots, watches the farm grow |
| reviews the follow-up tasks on the Kanban | undoes anything with ↶ and stops robots with ✋ |
| nothing for updates: the game fetches them itself (`scripts/README.md`) | comes back to the same world the next day |

The child never sees a terminal, a settings screen, an error message with code, or a text box.

## I. Costs

### Running costs (one child, about 20 play days a month, 30 minutes a day)

| Item | Assumption | Per month |
| --- | --- | --- |
| Planning: Claude Sonnet 5.5, $2 in / $10 out / $0.10 cached per million tokens | 15 plans a day × (≈ 5k cached + 2k fresh input, ≈ 600 output) ≈ $0.01–0.02 each, including cache writes | **$3–6** |
| Talking + checking: Claude Haiku 5.5, $0.10 in / $0.50 out | 60 lines a day × 2 calls × (≈ 3k in, 100 out) ≈ $0.0007 a line | **≈ $1** |
| Estonian voices: Neurokõne | the public API is free. Fixed lines are recorded once | **$0** |
| Voice input: Azure Speech F0 | 5 hours a month free. Expected use is ≈ 40 minutes (30 requests × 4 s × 20 days). Paid: $1 an hour | **$0** (≤ $1) |
| Hosting | the home machine. An optional small VPS instead: about €5 (not checked) | **$0** |
| **Total** | capped by the app's budget (default $5) and the Console spend limit | **≈ $3–7** |

With the subscription the two Claude lines cost **$0** extra (they use its limits).

Notes: prices are the Claude API list prices on 20 Dec 2026. Estonian takes more tokens than English, so
the ranges above are generous. Opus 5.5 ($4 / $20) as the planner would roughly double the planning
line. Turning AI off makes the game cost $0.

### Development costs

| Item | Estimate |
| --- | --- |
| Agent sessions | 16 follow-up tasks (002–017), 1 session each. Covered by the existing Claude Code subscription. If billed by API instead, roughly $5–20 a session → **$75–300 for the MVP** (a rough figure) |
| Parent's time | reviewing each task, 20–40 min (≈ 8 h); setup, 1–2 h; three playtests, 30 min each → **≈ 10–12 hours** over M1–M3 |
| Art, sound and music | **$0**: objects are built in code. CC0 sounds (Kenney, freesound CC0) where needed |
| Hardware | the existing computer. Optional later: a touch screen or tablet |
