> Run with: Opus 5.6 / high
> Machine: karel

# One island on two computers: plan it, and stop two open games from overwriting each other

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# One island on two computers: plan it, and stop two open games from overwriting each other

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md` (what is hard, all rows). This slice:

> Multiplayer what challenges?

## Analysis

- Release it only if 032 was fun. Step 1 is worth doing on its own if the game is ever open on two devices (024).

## Implementation Plan

Too big for one session. This one builds step 1, and splits the rest into follow-up files.

1. **Now a bug:** two browsers with the same world open save over each other. The server remembers who has it open (a heartbeat with a random id of the page). The second one shows a kind picture ("Saar on juba lahti teises arvutis") and opens when the first one closes.
2. Choose the connection (WebSocket through adapter-node's server, or server-sent events and POST) after reading the current docs, and try it over Tailscale.
3. Follow-ups, in this order: `players` in place of `player` with a save migration; the server puts commands in order for each tick and `hashWorld` compares; ↶ only for one's own; a profile with a face and a colour (time limit, reading, race level); then the first game for two, "Loe ja leia".

## Acceptance criteria

- [ ] Two browsers on one world: nothing either of them built is lost (e2e with two pages).
- [ ] A crashed or closed game frees the island within 30 seconds (unit test on a fake clock).
- [ ] The rest is split into suffixless files of one session each.

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #33 — end the commit subject with* `(#33)`*.*

_From Kanban card `deec6b18-3f63-45a5-9cfb-527402a5650b`, moved to the agent list._

_GitHub issue #33 — end the commit subject with `(#33)`._
