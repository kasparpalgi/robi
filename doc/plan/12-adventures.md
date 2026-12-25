# 12 — Adventures for two (and four)

Plan for task 046 (#46), 25 Dec 2026: the child likes to play with a friend, and *Super Bear Adventure* is full of ideas for that.
What fits this game, what does not, and in which order.

## The answer

The best thing in that game is not one of its modes, but that friends are **on the same island with one thing to do, and help each other**. So the first
one built is that: 🫐 **Moosiseiklus** (the jam adventure). It is on the living island, not in a level of its own, so whoever is there is in it,
and what it brings (animals, hats) stays on the island.

## From their game to ours

| In Super Bear Adventure | Here | Card |
| --- | --- | --- |
| Friends turned into enemies by purple honey, and rescued | purple jam rains on the animals. They are washed clean with water, and move to the island | **046, built** |
| Boss fights | the Jam King hops, shows with a ring where he lands, and is washed too. Inside is a bear | **046, built** |
| Coins, stars, outfits | stars on the island open hats for everybody on it | **046, built** |
| Helping a friend who is in trouble | who is in jam walks slowly. A friend's water takes it off at once | **046, built** |
| Up to 4 together, with friends from outside the family | the family plays together already. A guest plays along when the parent allows it at `/vanem` and the child says ✔: walks, washes and wears a hat, and changes nothing else (10) | **047, built** |
| Soccer | a ball, two goals, robots in the free places | `048` |
| Infection (tag) | "Kull": who is caught gets jam on, and catches too | `049` |
| Vehicles ridden together | one drives, the other sits beside and has the water | `050` |
| Secret places, other worlds | a boat trip to a second island with things to find | `051` |
| Rock, paper, scissors | kivi, paber, käärid: a quick one, both choose at the same moment | `052` |
| Super Bear Fighters | **not taken.** Two people who hit each other is what 06 rules out. The Jam King is the fight, on the same side | none |
| Ads, a shop, items for money | **never** (06) | none |

**Order.** `047` came first, because every other card is worth more with a friend who lives elsewhere. Next `048` and `049`: both need only a race-like
round and are over in two minutes. `050` and `051` are the big ones.

## How Moosiseiklus goes (built in 046)

1. 🏆 → 🫐 on the card. Purple rain, and Tilk calls everybody. Four animals (one more for each friend, and one more the next times) hide in the
   forest, on the hill, by the lake and on the beach. The rest of the island goes on, and one can also just build.
2. A tap on an animal, or 💦 for the nearest: the avatar runs there and washes it. With a friend, 💦 sends each to another one.
   A clean animal says what it is and runs after the one who washed it.
3. The Jam King hops towards the players. A ring shows for two seconds where he will land. Who stays in it is in jam for four seconds: slow, and no water.
4. Clean! Out comes a bear, there are fireworks, and the card shows the friends and the hats that have opened.

- **Nobody can lose, and there is no clock** (pillar 3). Jam goes off by itself, the king never wins, and ✖ or a reload costs nothing: who is already clean stays a friend, and
  the stars stay.
- **It needs no friend, but is better with one:** two find faster, and wash each other.
- **Not scary:** the king smiles and squeaks, jam has googly eyes, and nobody is hurt. The word is "pesema" (to wash), never to fight.
- **An end:** measured, a round is one to two minutes for one who only presses 💦 (half of it the king), under a minute for two, and longer for those who also look for the
  stars. All six hats are open after five rounds with every star, or about twelve without looking. After that there is nothing more to collect, on purpose: no daily rewards (01).

## How it is built

`sim/quest/` holds the rules, and it is part of the tick, so on a shared island every computer runs the same adventure (10). Four commands: `startQuest`,
`wash` (an animal, the king or a player, or the nearest), `leaveQuest` (only who began it, while they are there), and `wear` for a hat.
A race and "Loe ja leia" pause it. Saved: `album` (friends, stars, rounds) and each player's `hat` (05). The adventure itself is not saved.

A new animal: `FriendKind` in `shared/save.ts`, its look in `render/quest/friends.ts` and its name in `et.friends`.
A new hat: `HATS` in `sim/quest/hats.ts`, its look in `render/quest/hats.ts` and its name in `et.hats`.
