> Run with: Opus 5.5 / medium
> Machine: mac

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
