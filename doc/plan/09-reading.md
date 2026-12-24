# 09 — Learning to read and write, and learning to work with robots

Plan for task 022 (#22), written 23 Dec 2026. Off unless the parent turns on **Lugema õppimine** at `/vanem`.
The rule for all of it: **the game stays a game.** Reading makes the child more powerful on the island, and never
stands between the child and the fun.

## What the successful apps do, and what was measured

| Source | What it shows | What we take from it |
| --- | --- | --- |
| [36 studies of learning apps](https://journals.sagepub.com/doi/full/10.1177/23328584211004183) | apps help a little to moderately (+0.31 SD), more before school than in it, and more for narrow skills such as letters | letters and short words are the right goal. Don't promise more |
| [GraphoGame, 28 studies](https://doi.org/10.1002/rrq.256) | no effect on word reading on average (−0.02), but +0.48 where an adult takes part a lot | show the parent what is new this week, and make things to do together (10) |
| [GraphoGame's levels](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2020.00132/full) | hear a sound, choose its letter. 80 % right to go on, and extra rounds mix known letters with new ones | the same question, asked by a robot, mostly with letters the child knows |
| [Teach Your Monster to Read](https://www.teachyourmonster.org/tymtr-mini-games) | letter–sound matching → building words → following written instructions, with creatures to collect | the same three steps. Our reward is what gets built |
| [Duolingo ABC](https://duolingo-papers.s3.amazonaws.com/reports/edc-report-on-duolingo-abc.pdf) (no control group) and [Khan Academy Kids](https://www.tandfonline.com/doi/full/10.1080/17482798.2020.1863239) (13 minutes a day, controlled) | gains in 9–10 weeks of short daily use | short and often. Our session is 15 minutes already |
| [Text that lights up as it is read](https://doi.org/10.1016/j.compedu.2019.103703) | 4–5-year-olds looked at the print twice as much (19 % → 38 %) and knew more about print. Talking about the print worked better still. Other studies found [no gain](https://eric.ed.gov/?id=ED588978) | light the letters up as they sound, and then ask about them |
| [Asking again at growing gaps](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11087082/) | recalling beats seeing again. Growing and equal gaps end up alike | ask rather than show, and let the gaps grow so that known letters take no time |

**Sounds, not letter names.** Estonian teachers use the sound: "M on *m*, mitte *emm*", K is /k/ and not /kaa/
([Runno 2025, Tartu Ülikool](https://dspace.ut.ee/bitstreams/99f52d99-7c59-4be1-9f98-37d9f817d236/download)). With names, a child
reads "emm-aa-jott-aa" and does not hear *maja*. Estonian is almost written as it sounds, so sounds go a long way.
**Capitals first**, as the parent asked: one shape for each letter. Small letters come after whole words.

## The steps

| Step | What the child sees | Card |
| --- | --- | --- |
| **1. Seeing** ✅ built in 022 | big capitals. The mouse on a button: its letters grow one by one, each with its sound, then the whole word | — |
| **2. Which letter?** ✅ built in 029 | Kopp asks "Kus on see täht?" and says its sound. Three big letters, a tap, and the right one lands beside the child as a block with the letter on. A tap on the block says its sound | — |
| **3. Writing** ✅ built in 030 | once every letter is known: a letter that is missing from a word (M _ J A), then whole words, on a keyboard in the order A, B, D. **A word that is written gets built**: TORN → a tower | — |
| **4. Teaching the robots** ✅ built in 031 | Piilu (Vidin has not come yet) gets a letter of a word wrong, and the child corrects it. A robot follows a row of picture cards | — |

Step 1 works with a mouse only. On a touch screen a tap says the word as before, and step 2 is the first for both.

### Little learning, much fun: hard limits

- At most **one question every 3 minutes**, only when nothing else is going on, never in a race or in the intro.
- One question is one tap or one key. ✖ or walking away is fine, and nobody mentions it.
- A wrong answer: the right letter glows and sounds, and the game goes on. No "vale", no score, no lost stars.
- The answer always *does* something on the island: a block flies in, a chicken hops, a sign appears.
- No streaks and no daily goals (README, pillar 5).

### Remembering what is learnt

One small record for each letter and word, in `data/learning.json` (by child, since 037), not in the world, so that a new island doesn't forget it:

```ts
interface Learnt { box: 0 | 1 | 2 | 3 | 4; due: string; seen: number; right: number }   // by "M", "MAJA"
```

- Right on the day it is due → the next box, asked again after 1, 3 and 7 days, and the fourth time it is learnt. Right before that day →
  only counted. Wrong → one box back.
- **Box 4 is learnt.** It is never asked on its own again. It shows up only inside words, and spelling (step 1) skips its
  sound: the letter flashes by. A word whose letters are all learnt is just read whole.
- At most **3 new letters** at once: new until it has been right on two different days. Each question has one new or due letter among ones the child knows.
- Order: the letters of the child's own things first (A, I, U, M, L, S, T, K, O, R, N, E, P, J: they make MAJA, PUU, TORN,
  LILL, KALA), then V, H, Ä, Õ, D, G, B, Ö, Ü. Letters that look or sound alike (B/D, Õ/Ö, D/T, M/N, …:
  `ALIKE` in `shared/learning.ts`) never meet in one question.
- `/vanem` shows three rows (learnt, learning now, not yet) and one idea for this week without a screen.

Built in 029: `shared/learning.ts` (the rules), `/api/learning` (the file), `input/letterTool.ts` (when Kopp asks, and what an answer does).

### Writing, as built in 030

- **It begins when every letter has been right twice** (the parent's wish: typing once all letters are known). `/vanem` shows how many are there. A slip later
  does not close it again.
- **On the screen first, in the order of the alphabet.** The real keyboard joins when every letter has been right four times.
- Every other question is then a word with a picture (`WORDS`: up to 6 letters, the shortest first). First one letter is missing, the one the child knows least,
  among six. When that was right, the whole word is asked, on later days. A word has a record like a letter's.
- A wrong letter only wobbles. After two, the right one glows and sounds, and that counts as one wrong answer.
- What is written is made: an order for ✔ (TORN, MAJA, PUU), or the thing lands beside the child (KIVI, AUTO). ⌨️ is the same for the child's own word, also with
  a letter or two wrong (TRON). Matched on the device, never with the AI.

### Teaching the robots, as built in 031

- **🃏 Kaardirida**, among a robot's jobs in the command builder: 3 to 5 cards, ▶, and the card being done lights up. Two taps swap two cards. When the row is over,
  or ✋ has stopped it, the cards come back to be changed and tried again.
- **Exactly as they lie.** A card becomes a job only when its turn comes. Harvesting before planting: Tilk shrugs, "Enne tuleb istutada!", and asks at the end whether to swap.
- **One card "kui … siis …"**: at night, when a bed is dry, when a hen is near. If it is not so when its turn comes, the card is skipped.
- **Every fourth question is Piilu's mistake**: a word with one wrong letter, only with letters in box 4 (`shared/slip.ts`). An answer counts like any other.

### Learning AI agents

The child already runs three agents: a goal in words, a plan to look at, ✔ or ✖. The next step makes that visible:

1. **A clear order works better.** "Ehita maja" and "Ehita suur punane maja" side by side. The child sees what the words changed.
2. **A row of steps.** Three to five cards (mine · korja · too · ehita) that a robot follows exactly, also when the order is silly.
   That is funny, and it is debugging. Later one card "kui … siis …" (if it is night → light the lamp).
3. **Robots get things wrong.** Vidin says "See on M!" and holds up an N. The child checks and corrects. That is the most
   useful habit with any AI, and teaching someone is good practice.
4. **Team work.** Who does what: the child gives each robot a part of one build.

All of it works without a live AI (pillar 4). The words the child writes are matched on the device, as speech is.

## The letter sounds need an ear

Neurokõne can only say the *name* of a consonant, so the sounds are cut out of syllables (`src/lib/i18n/letters.ts`), at places
found by measuring, not by listening. **A person has to listen once** (`static/voice/letter.*.ogg`, or the mouse on a word). H, J, V and
the stops B, D, G, K, P, T are the likeliest to be wrong. If they are, the parent's own voice is the better source: 24 short recordings.
