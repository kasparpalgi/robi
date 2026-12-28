> Run with: Opus 5.5 / medium

# Estonian voice: the line bank, pre-recorded robot voices, read-aloud labels

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.5 / medium

# Estonian voice: the line bank, pre-recorded robot voices, read-aloud labels

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `02-child-experience.md` › Voice and › Estonian line bank). This slice:

> All player-facing text must be in natural Estonian. Use short sentences and simple vocabulary … Support … audio responses where technically practical. Use icons, illustrations, animations and voice rather than relying on text. Design for a child who may not yet read fluently.

## Analysis

- Depends on: 006 (object names), 008 (the voice setting).
- Affected files: `src/lib/i18n/et.ts` (every string has an id), `scripts/gen-voices.ts`, `static/voice/*.ogg`, `src/lib/audio/voice.ts`, `src/lib/server/speech/tts.ts`, `src/routes/api/tts/+server.ts`.
- TTS: TartuNLP Neurokõne, `POST https://api.tartunlp.ai/text-to-speech/v2` with `{ text, speaker, speed }` → WAV (22.05 kHz mono float). Checked 20 Dec 2026: 12 Estonian speakers (albert, indrek, kalev, kylli, lee, liivika, luukas, mari, meelis, peeter, tambet, vesta), about 2.6 s for a short line. `ffmpeg` is on the dev machine for WAV → OGG/Opus.

## Implementation Plan

1. Write the line bank in `i18n/et.ts` (about 300 lines). Onboarding, reactions, help requests, discoveries, ideas, "can't do that", sunset, every object, category and job name. Follow the style in 02 and the rules in `kid-mode.md` (≤ 2 short sentences, the informal "sina", no praise for everything).
2. `npm run voices`: for each line not yet in `static/voice/manifest.json` (keyed by a hash of text + speaker + speed), call Neurokõne, convert with ffmpeg to OGG/Opus 32 kbit/s, and write the file. `-- --list` prints all lines for the parent to read.
3. Voices: let the parent choose by ear. Write `static/voice/samples/` with one line in each of the 12 speakers, and suggest one per robot (and a narrator) in Results. A small pitch or rate offset per robot in `audio/voice.ts` gives each its character.
4. `audio/voice.ts`: `say(lineId | text, robot)` plays the file, shows a speech bubble with icons, and queues lines so they never overlap.
5. Read-aloud: tapping a category, card or job button says its name once (the same files).
6. `/api/tts`: server proxy for new (AI) lines. The same hash cache in `data/tts-cache/`, a 140-character limit, rate-limited. Not used until 015.

Note: it was started but didnt finish on tservo so see uncommitted changes there first.

## Acceptance criteria

- [ ] Every string in `i18n/et.ts` has a recorded file. A test fails if a line id has no file in the manifest.
- [ ] Tapping any category, object card or job button plays its Estonian name (e2e checks the audio element's source).
- [ ] `npm run voices` re-records only changed lines (a second run makes 0 requests).
- [ ] `static/voice/samples/` has all 12 speakers, and Results lists the suggested voice per robot.

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] listened to 10 random lines (list them in Results)

_From Kanban card `d2f812ca-46b9-435f-be6e-ca4881b6eae8`, moved to the agent list._

_GitHub issue #9 — end the commit subject with `(#9)`._

## Results

**Summary** — The game speaks Estonian. 337 lines are written and recorded: 150 words and short sentences read by a narrator
(buttons, colours, materials, categories, 27 objects, jobs, things, places, command sentences, idea cards) and 187 robot lines for Kopp,
Tilk and Piilu. Tapping a button with `data-say` says its name. `voice.say(id | text, robot)` plays robot lines one after the
other with a picture bubble. A button name replaces an older one but never cuts off a robot. `/api/tts` makes new lines
(140 characters, 20 new ones a minute, at most 500 kept in `data/tts-cache/`). The parent's "Robotid räägivad" switch now works:
off means no sound, bubbles stay. `npm run voices` cuts the 0.6 s of silence that Neurokõne leaves at both ends, so names come at once.

**Suggested voices** (chosen by measured pitch and by name, **not by ear**; the parent decides, `static/voice/samples/`):

| Who | Speaker | Measured pitch | Playback rate |
| --- | --- | --- | --- |
| narrator (buttons) | mari | 230 Hz | 1.00 |
| Kopp | tambet | 134 Hz | 0.94 (lower) |
| Tilk | vesta | 190 Hz | 1.06 |
| Piilu | luukas | 251 Hz | 1.08 (higher) |
| Vidin (M4), free | lee | 269 Hz | – |

The others: kalev 87, peeter 88, indrek 94, albert 96, meelis 104, liivika 159, kylli 197 Hz. To change one, edit
`src/lib/audio/voices.ts` and run `npm run voices` (about 1 minute per robot).

**Files changed** — created: `src/lib/i18n/bank.ts`, `src/lib/i18n/lines/{kopp,tilk,piilu}.ts`, `src/lib/audio/{voice,voices}.ts` (+ test),
`src/lib/server/speech/tts.ts` (+ test), `src/routes/api/tts/+server.ts`, `src/lib/ui/Speech.svelte`, `scripts/gen-voices.ts`,
`static/voice/` (349 files, 3.2 MB, with `manifest.json`), `tests/voices.test.ts`, `tests/e2e/voice.e2e.ts`, `doc/todo/018-saveDuringSave.md`.
Modified: `src/lib/i18n/et.ts`, `src/lib/game.svelte.ts`, `src/lib/play-clock.ts`, `src/lib/ui/{BuildBar,Catalog,Hud,Joystick,ObjectRing,TimeUp}.svelte`,
`src/routes/+page.svelte`, `tests/e2e/robi.d.ts`, `CLAUDE.md`, `package.json` (0.8.0), `doc/plan/{01,02}` (one wording).

**Verification**
- [x] `npm run check`: 0 errors.
- [x] `npm test`: 552 pass.
- [x] `npm run test:e2e`: every test passed, run in groups. "restoring yesterday's snapshot…" failed once and passed on the rerun: an older
  bug in `save-client.ts`, not part of this task → 018.
- [x] `/api/tts` tried live: a new line took 0.5 s, the second time 6 ms from the cache.
- [ ] Listened to 10 random lines: **not done, an AI session cannot hear**. Checked by measuring instead: every file has sound, 0.34–4.7 s
  long, and none is cut to nothing. For the parent to hear, drawn at random (`static/voice/<id>.ogg`): `kopp.nextColor`, `tilk.thirsty`,
  `piilu.trampoline`, `kopp.memHouse`, `ideas.exploreCave`, `colors.10`, `piilu.memCave`, `places.hill`, `piilu.cannot`, `tilk.greet2`.

**Acceptance criteria**
- [x] Every string in `i18n/et.ts` has a recorded file, and a test fails without one — `tests/voices.test.ts` "is recorded" (also fails when a text changed).
- [x] Tapping any category, object card or job button plays its name — e2e "every category and object card…" (6 + 27) and "the build bar
  and the ring of buttons…". Job buttons do not exist until 012: their words are recorded, and they need only `data-say="jobs.build"`.
- [x] `npm run voices` re-records only changed lines — second run: "349 lines, 0 requests, 0 failed".
- [x] `static/voice/samples/` has all 12 speakers, and the suggestions are above.

**Deviations** — The robot lines are in `i18n/lines/`, not in `et.ts`, to keep files short. Files are named by line id, and the manifest holds the
hash. "Mu porgandid on janus" in the plan is not correct Estonian: now "Mu porganditel on janu". The colours have real names instead of
"Värv 1". `/api/tts` sends WAV, so the home server needs no ffmpeg. Robots say nothing in the game yet: they arrive in 010. The recordings are
Ogg/Opus, which Safari plays only from version 18.4.

**Note** — The "uncommitted changes on tservo" above were this run: it started on tservo from the backlog file (clean tree, no
stash) and was still working when the Kanban card was moved to the agent list.
