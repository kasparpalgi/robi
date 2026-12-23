> Run with: Opus 5.6 / high
> Machine: karel

# 🏆 Two people race each other at one computer

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏆 Two people race each other at one computer

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md` (what to play, and rows 3 and 5 of what is hard). This slice:

> Multiplayer what challenges?

## Analysis

- Depends on nothing. The races were built for this (027, 028): every lane has the same course and rules.

Kaspar: Nono each person on different machi e and you are in Karel so first do:

What is needed: (commands in \`scripts/README.md\` › On Karel):

1\. Sign Karel in to Tailscale, and turn off its key expiry.

2\. In the Tailscale access rules, let only the family reach port 443 of \`tag:sentry\`. Without this, everybody in that

   tailnet can open the game, use the AI, and set the PIN if they come first.

3\. Run the \`tailscale serve\` line, open the address on another device, set the PIN at \`/vanem\`, and look that the

   "no microphone" note is gone.

4\. Copy the MateBook's \`data/\` first if the child should continue the same island.

If needed Tailscale logged in on Chrome on Mac and I can authorise if something needed.

## Implementation Plan

1. On the 🏆 card: 🤖 (as now) or 🧑‍🤝‍🧑 (a person). The second avatar gets its own look and colour with one tap.
2. `Side.who` (`sim/race.ts`) becomes a robot or a person. Move what the race reads from `world.player` to the runner of its lane: `startRace`, `keepInLane`, `tickRace`, `upToStep`. The second runner lives in `world.race` only, so the save doesn't change.
3. Keys: the arrows and Space for lane 1, WASD and Shift for lane 2 (WASD does not turn the camera in such a race). On a touch screen, a tap in a lane moves its runner. The camera holds both lanes and doesn't turn.
4. A handicap for each: ⭐ to ⭐⭐⭐ on the card, which changes that lane's goal or speed. The loser of two races in a row gets it easier.
5. No stars won and no losses counted against a person. The rival robot cheers for both.

## Acceptance criteria

- [ ] All three races can be won from either lane (unit test).
- [ ] Both run at the same time with both sets of keys held down (e2e).
- [ ] Afterwards the island, and the stars won against the robots, are as they were (unit test).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`
- [ ] the parent and the child race each other. **Whether they enjoy it decides if 033 is released.**

*GitHub issue #32 — end the commit subject with* `(#32)`*.*

_From Kanban card `f892f651-7160-47f3-8741-f40147c6aba2`, moved to the agent list._

_GitHub issue #32 — end the commit subject with `(#32)`._
