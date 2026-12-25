# 06 — Safety architecture and parental controls

## What could go wrong, and what stops it

| Risk | Stopped by |
| --- | --- |
| A stranger contacts the child | there is no chat and there are no accounts. Only a device with a secret link gets in, and a guest only looks and races. It plays on the child's island only with the parent's switch (off by default) and the child's ✔, and can build or remove nothing there (10) |
| The child leaves the game for the internet | no links in the game. A strict CSP (`connect-src 'self'`). Kiosk mode on the device (08) |
| Ads or purchases | none exist. No payment or ad code |
| The AI says something unsuitable | 5 layers, below. Most speech is fixed, hand-written lines |
| The AI "does" something harmful | the LLM returns schema-checked **data**. The simulation allows only catalogue ids and robot capabilities (04) |
| The child shares personal details | robots never ask. Memory never stores the child's words. Data stays on the home server |
| Images or content from outside | none generated or fetched. Every model is built in code from primitives |
| The API key leaks | `.env` on the server only. `$lib/server` code never reaches the browser. The key's workspace has a spend limit |
| The child bonds with the robots as friends | robots are openly robots, never say they love or miss anyone, never ask the child to return. Sessions are capped |
| The cost runs away | a daily call cap, a monthly budget in the app, and the Anthropic Console's spend limit on top |
| Something scary | no combat, no game over, no darkness that hides things, no jump scares. The night is calm. Monsters only if funny: the Jam King (12) is washed, not beaten, smiles, and only makes slow for four seconds |

## Five layers around every LLM call

1. **Input check** (`server/ai/safety.ts`, no LLM). Normalise and trim to 300 characters. An Estonian and
   English blocklist (insults, sexual and violent words, about 150 stems). Patterns that look like contact
   details (phone numbers, e-mails, "ma elan …" + a street) are **removed before sending** and logged as
   `[eemaldatud]`. A blocked input never reaches the LLM. The robot answers with a fixed line:
   "Sellest ma rääkida ei oska. Ehitame midagi!"
2. **Prompt.** Persona and safety rules (04). Anthropic's child-safety system prompt, if Anthropic
   provides one. Rules over chatter: "Answer only about the island and building."
3. **Structured output.** The answer must match the `Plan` / `Talk` zod schema. `say` is at most 140
   characters, and ids are enums. Anything else → retry once → offline fallback.
4. **Output check.** The same blocklist on `say`. Then a **second opinion from Haiku 5.5**
   (`/api/ai/check`, about $0.0003 a line): "Is this suitable for a 6-year-old? yes/no + reason", as a tiny
   schema. "No" → a fixed fallback line. Default on, and the parent can turn it off.
5. **Game rules.** The simulation checks the plan like any tap (05). It cannot run code, open URLs or
   change settings.

Every call, blocked or not, is written to the AI log with its cost.

**🛠️ (04) is for an older child**, so its limits are its own: off until the parent turns it on for that child, and closed to guests.
The blocklist is shorter (`FINE_FOR_OLDER`), and the second opinion asks about a 13-year-old. The prompt refuses tasks about the parent's area, play
time, who gets in, these safety rules, keys and other programs, and the task file repeats that to the coding agent, above the wish
(`server/github.ts`). What a wish changes in the game reaches the six-year-old too: the parent sees each one as an issue on GitHub and in the AI log.

## The parent area (`/vanem`)

- **Getting in:** a 4–6 digit PIN, set on the first visit (scrypt hash in `settings.json`). Five wrong tries
  lock it for 5 minutes. Opening it from the game takes a 3-second long-press on a small gear icon, so a
  child doesn't stumble into it. The page itself is plain and in Estonian, and it can be in English too.
- **Settings:**
  - session length (default 15 min) and daily total (default 60 min). "+5 min today".
  - AI: off / only with a parent nearby (a parent taps "Olen siin" (I'm here) each session) / solo. The models.
    The daily call cap (default 60) and the monthly budget (default $5). This month's spend so far.
  - voice output on/off. Voice input on/off and its provider. The output check (the Haiku second opinion) on/off.
  - learning to read (09): big capitals, and a word under the mouse is spelled out.
  - calm building (robots don't interrupt). How hard the 🏆 races are. The graphics quality.
- **AI log:** today's and earlier days' requests: what the child said, what the robot answered, blocked
  ones marked in red, and the cost. This is the monitoring Anthropic expects from apps for minors.
- **Worlds:** a list of the daily snapshots → "Taasta" (restore) with a confirmation. Export a world as
  JSON. Start a new world (with onboarding).
- **Typing for the child:** a text box to send a request to a robot ("Ma tahan lendavat autot"). This is
  the "parent holds the keyboard" mode from `kids/README.md` when voice input is off.

## Rules for content

- All fixed lines and all object names are written by hand and read through by the parent once (task 009).
- Adventure content (M5) follows the same rules: problems come from lost things, broken bridges and
  hungry animals, never from danger. No death, no chasing, no countdown timers.
- Robots disagree kindly and never mock anyone. When the child is wrong, a robot says so gently
  ("Hmm, see kukkus ümber. Proovime laiema alusega?").

## Compliance

- **Anthropic's guidelines for organisations serving minors** (support article 9307344, March 2026)
  ask for: safety measures (the five layers), content moderation (layers 1 and 4), monitoring (the AI log),
  telling the user that it is AI (robots say they are robots, and the parent area says which model runs),
  and following child privacy law. Age verification is the parent's PIN plus a single family server.
  The API key is held by the parent under Anthropic's Commercial Terms. The child never has an account.
- **GDPR (EU and Estonia):** the parent is the data controller for their own child. Nothing leaves the home
  except the text sent to the LLM and the audio sent for speech recognition, which the game never stores. (The 10
  test wishes recorded at `/vanem/haal` are the exception: they stay in `data/stt-samples/` until the parent deletes them there.) The Anthropic API doesn't
  train on API data by default. Logs are deleted after 30 days. The parent area can delete a whole world
  and its logs.
- **Screen time:** the defaults follow TAI (2025): 10–15 minutes at a time, at most 1 hour a day for
  ages 2–6, on a big screen rather than a phone.
