# 10 — Playing together (multiplayer)

Plan for task 022 (#22), written 23 Dec 2026. "Multiplayer what challenges?" can mean two things, and both are answered:
what to *play* together, and what is *hard* about building it.

**Who:** the family, and friends the parent has given a link to (032: they need no Tailscale). No strangers, no chat, no accounts.
That changes one line of the first plan ("Never: multiplayer"), and nothing else in 06.

## What to play together

| Challenge | How | Why it is good | Card |
| --- | --- | --- | --- |
| **The three races, against a person** 🏆 | tower, carrots, gold, side by side in two lanes. The better player gets a slower lane or a higher goal | the races were made for it: any lane can have any runner | `032` |
| **Loe ja leia** (read and find) | one sees a word (KANA) and the other has the camera and walks. Together they find it. Then they swap | an adult who takes part is what made GraphoGame work (09) | after `030` and `033` |
| **One bridge, two banks** | each builds from their own side, and they must meet in the middle | talking is the only way to do it, and nobody loses | after `033` |
| **Guess what I build** | one gets a picture, builds it with 10 blocks, and the other says what it is | drawing and guessing, with blocks | after `033` |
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
| 5 | Two at one computer: one camera and one mouse | only the races: both lanes fit in one picture. Arrow keys against WASD. No split screen |
| 6 | Bedtime: the time limit is for one child | each player has their own time. The island sleeps when the last one leaves |
| 7 | Settings are for one child: reading on or off, what is learnt, the race level | a small profile (a face and a colour, no name), chosen with one tap at the start |
| 8 | A slow or lost connection | the other avatar stands still and yawns. Your own game never waits longer than half a second |
| 9 | Safety | a device gets in with a secret link: the family's, or a guest's that only looks and races (`server/gate.ts`). There is nothing to type to each other |

**Built in 032:** the races, each person on their own computer (the parent's choice, instead of two at one computer), and row 1: the first
page on an island saves it, and any other is a visitor.

**Order:** `032` shows in an evening whether the child enjoys it at all. Only if so, `033`
(two computers), which is several sessions of work and has to be split again when it is released.
