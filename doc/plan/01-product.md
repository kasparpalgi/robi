# 01 — Product: gameplay loops and MVP

## Who plays

- A child of almost six who speaks Estonian, doesn't read yet and loves Minecraft and Roblox.
- Plays on a big screen (laptop or desktop, a touch screen later) for 10–15 minutes at a time.
- The parent is a developer who sets the game up once and then stays out of the way.

## Gameplay loops

| Loop | Length | What happens | Why it is fun |
| --- | --- | --- | --- |
| **Make** | seconds | tap → a block or object appears with a "plop" sound and a puff | instant power, nothing to read |
| **Direct** | 30–90 s | [robot] + [job] + [thing] → the robot walks over and builds it, animated | "I told it and it did it" |
| **Discover** | minutes | Piilu finds a treasure or a cave → walk there → a new object or colour unlocks | surprise, a reason to explore |
| **Help** | minutes | a robot asks: "Mu porganditel on janu. Kas aitad kasta?" → the child helps → it grows, the robot dances | feeling needed, a cause and its effect |
| **Return** | days | the world is as the child left it. Carrots grew overnight, and a robot remembers yesterday's build | "it's *my* world" |

Return is not driven by streaks, daily rewards, notifications or a robot saying "come back". The only
pull is the child's own unfinished ideas.

## One world, three layers (the request's three modes)

- **Creative layer (always on).** Unlimited blocks and objects: place, move, rotate a quarter turn, copy,
  recolour, resize (S/M/L), remove and undo. A robot can build whole structures from a description.
- **Living layer (always on).** Robots have a daily schedule, jobs, a memory and opinions. Animals
  wander. Day and night pass: a game day is 10 minutes, and night is calm with stars and glowing lanterns.
  The parent can switch on "rahulik ehitus" (calm building): the robots work but don't interrupt.
- **Adventure layer (invitations).** A robot with a "!" bubble has a small job: find something,
  fix something, or build a bridge over the stream. The child can say yes or ignore it. Nothing is lost
  by ignoring it. The first big one is 🫐 Moosiseiklus (#46): the animals are covered in jam, and everybody on the island washes them (12).
- **Challenge layer (invitations, #27, #28, #40, #59, #60).** 🏆 has a race against each robot, with a picture and the stars won. Each trains another
  movement: the tower against Kopp (jump over the step), the carrots against Tilk (steer round the hay) and the gold against Piilu
  (wait for the gate to open). A fourth is in speedboats, against Piilu: crates from one island to another, round rocks, a log and
  Jassu, the family's Rottweiler, who swims after the boats and is the hardest to get past. It is on an open sea, and the camera rides along behind the child's boat. A fifth is a
  rally against Kopp (#59): cars on a forest road, through gates to the far end and back, past tyres and mud, over a hump they fly off, and over arrows that push them. Since #60 it begins in a garage: the child chooses a car, its colour and one of three roads
  (the forest, a snowy one with ice, a desert at night with a rope bridge). The cars only look different, and stars from the races open two more. The child's own best run can drive along as a see-through car: no numbers, no clock. The parent chooses one of three difficulties at `/vanem`, and no race or road is locked. After two losses in a
  row the robot gets a little slower each time, and nobody says so. Only the race can be lost, never the island: the course lies over
  it for a minute, and then everything is as it was.

## The robots

| Robot | Job | Skills (capabilities) | Typical day |
| --- | --- | --- | --- |
| **Kopp** (yellow, with a digger bucket arm) | builder | move, build, transport, talk, help | checks buildings in the morning, builds jobs and its own projects by day, charges in the evening |
| **Tilk** (green, with a watering-can head) | farmer | move, plant, harvest, collect, talk, help | waters, plants and harvests carrots, feeds the chickens |
| **Piilu** (blue, with a periscope eye) | explorer | move, explore, collect, transport, talk, help | walks the shore and the hill, finds treasures, brings materials to Kopp |
| **Vidin** (orange, M4) | inventor | create (new objects from parts) | tinkers in the workshop |

The robots cooperate where you can see it. For a big build, Piilu carries a pile of blocks to the site,
Kopp builds and Tilk plants flowers around the result. The code splits the work by skills (04). Robots
don't argue, and they never call the child's work bad. When they don't understand, they say so plainly.

## B. MVP specification (M1 + M2 + M3)

**World.** One island, 64 × 64 blocks and 32 high: a meadow, a small lake, a beach, a forest patch, a hill
with a small cave, and a charging station that is the robots' home. A third-person camera follows the
child's avatar, who is chosen at the start from 6 looks and 8 colours. The child is never asked for a name: a parent can give one at `/vanem`.

**Movement.** Tap or click the ground to walk there (path-finding on the grid). The arrow keys and a
touch joystick also work. Space or the jump button jumps one block. The camera follows smoothly by
itself. The child turns it with WASD, with a finger, or with the mouse while 👀 is on. With 👀 off the mouse
only taps, so a hand that slips never moves the view (#26). It stays where the child turned it until the avatar walks.

**Blocks.** 12 colours and 4 materials (wood, stone, glass, "candy" pastel). Tap to place, or tap with the
eraser to remove. A see-through ghost shows where a block will go.

**Objects (30, in 6 picture categories).** Every one does something when tapped:

| Category | Objects and what a tap does |
| --- | --- |
| Loodus (nature) | tree (shakes, an apple falls) · flower (opens) · bush (a bird flies out) · rock (rolls a little) · mushroom (bounces) |
| Talu (farm) | fence (its gate swings open) · carrot bed (plant → water → harvest) · chicken coop (a chicken pops out) · hay bale (rolls) · well (water splashes) |
| Mänguväljak (playground) | slide (the avatar slides down) · swing (the avatar swings) · trampoline (big bounce) · carousel (spins) · sandbox (a sandcastle appears) |
| Sõidukid (vehicles) | car (drive it with tap-to-move or the keys, with a friend beside) · boat (the same, on the lake and the sea) · balloon (rises and comes back) · rocket (launches, confetti, lands) · train wagon (rolls along a track) · ramp (the car jumps off it) · cone (falls when the car hits it, and stands up again) · puddle (splashes) |
| Maja (house) | door (opens) · window (lights up at night) · stairs (walkable) · lamp (on/off) · bed (the avatar naps → it becomes morning) |
| Lõbus (fun) | flag (waves, recolourable) · pool (splash) |

Custom options: colour on all of them, size S/M/L on trees, flowers, balloons, rockets and the pool,
and a second colour on the car, boat and flag.

**Robots.** Kopp, Tilk and Piilu with schedules and the skills above. Spoken Estonian lines come from a
fixed line bank (offline) and from AI (when it is on).

**Giving tasks.** The visual command builder [robot] + [job] + [thing] (02), tapping a robot, or voice.
Before a build, a see-through preview appears. Then a ✔ or ✖ button, and the build is animated.
✋ **Stopp** halts a robot, and ↶ **Tagasi** removes a whole build in one step.

**Ready-made structures (no AI needed).** house, treehouse, tower, bridge, pool, slide tower, fence
ring, animal pen, castle, path, and for the car a ramp, a row of cones and a puddle. Each takes parameters (size, colour, floors).

**AI building (M3).** Free requests such as "Ehita mulle suur puumaja, kus on bassein ja kolm liumäge"
become a plan made from those structures and objects (04). When something isn't possible, the robot
offers the closest thing it can make.

**Save.** Autosave every 30 s and on exit, kept on the server. A snapshot every day: the parent can roll the world back.

**Onboarding.** The first five minutes (02). **Parent area.** PIN, session length, AI switch and
budget, voice on/off, the AI log, and world snapshots (06).

## Out of the MVP (later milestones, see 07)

New objects invented by the child (M4), world rules such as "kõik loomad lendavad" (all animals fly, M4),
generated adventures and new islands (M5), weather, ridable machines and more animals (M6).
Later, family only: playing together (10). Never: strangers, chat with other people, a shop, ads, or links out of the game.
