# 10 — Playing together (multiplayer)

Plan for task 022 (#22), written 23 Dec 2026. "Multiplayer what challenges?" can mean two things, and both are answered:
what to *play* together, and what is *hard* about building it.

**Who:** the family, and friends the parent has given a link to (032: they need no Tailscale). No strangers, no chat, no accounts.
That changes one line of the first plan ("Never: multiplayer"), and nothing else in 06.

## What to play together

| Challenge | How | Why it is good | Card |
| --- | --- | --- | --- |
| **The races, against a person** 🏆 | tower, carrots, gold, speedboats (`040`), side by side in two lanes. The better player gets a slower lane or a higher goal | the races were made for it: any lane can have any runner | `032` |
| **Loe ja leia** (read and find) | one sees a word (KANA) and the other has the camera and walks. Together they find it. Then they swap | an adult who takes part is what made GraphoGame work (09) | `038` |
| **One bridge, two banks** | each builds from their own side, and they must meet in the middle | talking is the only way to do it, and nobody loses | after `035` |
| **Guess what I build** | one gets a picture, builds it with 10 blocks, and the other says what it is | drawing and guessing, with blocks | after `035` |
| **Boss and robot** | one gives orders in cards, the other follows them exactly | clear orders, from both sides (09, step 4) | after `031` |

Most are **together against the task**, not against each other: a six-year-old against an adult or a big brother loses too often.
Where they do race, each has a handicap of their own. In [a study of 77 parents and four-year-olds](https://ir.vanderbilt.edu/handle/1803/17365)
playing one app, tips for the parent before each activity did not make the playing together better on average. So a two-player
game has to *need* the second person, not just invite them.

## What is hard about building it

| # | Problem today | Answer |
| --- | --- | --- |
| 1 | Each browser runs its own island and saves **all of it**. Two open browsers overwrite each other, and the last save wins. **This can already happen today** with the game open on two devices | the first part of `033`: the server knows who has the island open, and the second one waits or joins |
| 2 | Two people must see the same island | the simulation already changes only through commands, in fixed ticks, from a seed. The server puts the commands in order and every browser runs them on the same tick. `hashWorld` checks once in a while that they agree |
| 3 | The world has one `player`. About 20 files use it | `players`, by id, with a save migration. The biggest and dullest part, so it goes first and changes nothing to see |
| 4 | "Mine" and "yours": who may remove what, and what ↶ does | ↶ takes back only your own. Removing the other's work asks *them* with ✔ or ✖ |
| 5 | Two at one computer: one camera and one mouse | one picture that shows both. Arrow keys for the child, WASD for the grown-up. No split screen (built in 065, the races in 066) |
| 6 | Bedtime: the time limit is for one child | each player has their own time. The island sleeps when the last one leaves |
| 7 | Settings are for one child: reading on or off, what is learnt, the race level | a small profile (a face and a colour, and a name if the parent gives one), chosen with one tap at the start |
| 8 | A slow or lost connection | the other avatar stands still and yawns. Your own game never waits longer than half a second |
| 9 | Safety | a device gets in with a secret link: the family's, or a guest's that only looks and races (`server/gate.ts`), and plays along when the parent has allowed it and the child says ✔ (047). There is nothing to type to each other |

**Built in 032:** the races, each person on their own computer (the parent's choice, instead of two at one computer), and row 1: the first
page on an island saves it, and any other is a visitor.

**Built in 033:** row 1 for certain. The server takes a save only from the page that has the island, so a computer that was asleep can't save over
the other one when it wakes. What it had built and not saved is kept as a copy, and the parent can take it back at `/vanem`. A crashed or closed
game frees the island within 30 seconds.

**Built in 034:** row 3. `World.players` by id (`p1` is the child whose island it is), and `apply(world, cmd, group, by)` says who gives a command.
Nothing new to see: there is still one player on each computer's island until `035` puts the commands in order.

**Built in 035:** rows 2 and 8. The family's second computer plays on the same island: it walks, builds and gives orders. A guest still only looks and races.

- **One order.** The server names a turn ten times a second: the commands since the last one, then the ticks to run. Every page runs the same turns, and nobody waits for anybody else.
  A child alone on the island gets no turns, and nothing is slower for them.
- **Coming in.** A page gets the whole world from the one who has the island, with paths, animals and ↶, and runs on from that tick.
- **The same on both.** Every 5 seconds each page tells a hash of the whole world. If they differ, the joined page gets the whole world again. The child sees nothing of it.
- **Lost connection.** After half a second the avatar yawns. After 3 seconds the page plays on by itself, and when it is back, the blocks and objects placed meanwhile are placed on the shared island.
- **A race** is only on the computer of the one who runs. On the other one that avatar yawns, and life goes on. When both race, the island waits.
- **Who is who:** the first page is `p1`, the child. The first five minutes are `p1`'s. The letters and the time limit are the chosen child's since `037`.

**Built in 036:** row 4. ↶ takes back only your own: a place that somebody else has written since stays as it is, also when it looks the same
(`sim/marks.ts`). ✋ stops only your robots while somebody else is there. Removing what the other one built today asks them with their face and a picture
of the thing, ✔ or ✖, and no answer in 10 seconds is ✖ (`sim/ask.ts`). Who built what is not saved: after everybody has left, nothing is asked.

**Built in 037:** rows 6 and 7. A profile (`shared/profile.ts`) is a face and a colour, with that child's time limit, letters, reading, race level and stars.

- **Choosing.** With two or more, the game begins with the faces, and one tap starts it as that avatar. One whose time is up for today sleeps 🌙. With one profile nothing is asked.
- **The parent** adds, changes and removes them at `/vanem` → Mängijad. Voice, AI, calm building and graphics stay the same for everybody.
- **Bedtime.** Each page counts its own child's time. Who is done sees the sunset and leaves, and the other plays on. The robots go home when the last one's time is up.
- **Nobody chose** (one profile, and a second computer joins): that player has no time limit, letters or stars, as in 035.

**Built in 038:** "Loe ja leia", the first game that needs two. It is on the 🏆 card while somebody else is there, also a guest, and it is asked for like a race.

- **Six words, by turns.** One sees the word in big capitals, and 🔊 spells it out. The other sees three to five things on their island, and taps one. They tell each other in the room, or on a call of their own.
- **Neither page has the other half.** The server deals the word to one and the things to the other, and it judges the tap.
- **Nobody loses.** Right: both cheer, and the roles change. Wrong: a giggle, and after two the first letter is over the right thing. No other thing begins with that letter.
- **Which words.** A child who learns to read gets words of up to 6 letters, with only letters it has found twice. With too few of them Kopp says that some letters come first. A child who does not learn letters
  gets the same short words with any letter, and somebody without a profile, or a guest, gets longer ones (KARUSSELL). What is still in a treasure chest is never among the things.
- **At the end** a picture of the two with the six things. The island has waited, and is as it was. Who is left alone hears a kind line, and has the island.

**Built in 052:** kivi, paber, käärid (12), asked for in the same way. The server tells neither page what the other has chosen before both have.

**Built in 046:** 🫐 Moosiseiklus, an adventure on the shared island: everybody washes the animals and the Jam King together (12). It needs nothing new
from the server: it is commands and ticks like the rest. A guest can play it only on their own page, because a guest has no commands on the shared island (until 047).

**Built in 047:** a friend from another home plays on the child's island (`server/door.ts`).

- **Two have to say yes.** The parent once, at `/vanem` › Kõigile (off by default), and the child each time: 👋 on the guest's page asks, and the child sees the guest's face, ✔ or ✖. After ✖ the guest can ask again in a minute.
- **What a guest can do there:** walk, wash, wear a hat, change the avatar, kick the ball, play tag, and sit beside one of the family in a car or a boat (050). The server drops every other command, whoever sends it. The guest's races are on its own page, as before.
- **It is the family's island.** A guest never saves it, never gives it to another page and never gets it. When the last of the family leaves, the guest looks at a copy again, and has to ask anew. When only the guest's own connection breaks, it need not.
- **Four at most.** More of the family still get in.

**The connection:** server-sent events down and POST up. Measured in 032 through the address on Karel: about 0.2 seconds from one screen to the other.
That is enough for building together, and it needs no WebSocket server beside adapter-node.

**Order:** `032` shows in an evening whether the child enjoys it at all. Only if so, one session each: `034` players (row 3) → `035` one order of commands
(rows 2 and 8) → `036` ↶ for one's own (row 4) → `037` profiles (rows 6 and 7) → `038` "Loe ja leia", the first game for two.

**Built in 065:** row 5, two at one computer (`lib/pair.ts`). 👥 brings the second player. The child has the arrow keys, Space and Enter, the grown-up always W A S D, Q and E, and each may have
an Xbox controller. The camera steps back to show both, and neither can walk out of the picture. It works on an island shared with other computers too: the second one is a player of the
same page (`p1b`), comes and goes with it, and its commands go through the server like the rest. The mouse is the child's.

**Built in 066:** the races for two at one computer. The 🏆 card has 👥 beside 🤖, and the grown-up runs in the other lane. They choose the stars for this race together, nobody wins any, and one who loses twice in a row needs less.
In the boats and the rally one picture shows both: it never turns round, for then the keys of one of them would turn too.

**Built in 048:** ⚽ Jalgpall, football for everybody on the shared island (12). It is commands and ticks too, so every page has the same ball. Unlike the adventure, the island waits meanwhile, on all the pages.

**Built in 051:** ⛵ Saladuste saar, a second island (12). Everybody sails there together: the whole island is swapped by a command, on every page in the same tick, and swapped back. Since 054 the family builds there together too.
The own avatar is not drawn ahead of the server here: the ball is not either, and a foot has to be where the ball is hit.
