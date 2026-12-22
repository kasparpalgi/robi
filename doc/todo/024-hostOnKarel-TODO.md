> Run with: Opus 5.6 / medium
> Machine: dell

# Run the game on Karel, for the family only, over https

## Original Requirement

[NEVER REMOVE]

> 

# Run the game on Karel, for the family only, over https

## Original Requirement

Follow-up of #23. From that request:

> To play from anywhere, use your own server, Karel. … Family only: run the game on Karel with Tailscale. It's private, gives you https so 🎤 works. … Putting the game on Karel has no task yet. I'd do it before multiplayer, and it would also give you 🎤 on other devices at home.

## Analysis

- Optional: the MateBook alone is enough for the child to play and to record. This is for other devices.
- Seen on Karel on 22 Dec 2026: the repo is there with a `.env`, Claude Code has a login, there is no `data/`. Node is 22.23.2 and its tests failed under Node 22 before, so it needs Node 25 or newer. Tailscale is installed but **logged out**.
- **A person first:** sign in with `sudo tailscale up` on Karel, and install Tailscale on the devices that will play.
- The service file is `scripts/robotisaar.service`. It starts `/usr/bin/npm`, so check that this is the new Node.
- `tailscale serve` only, never `funnel`: the AI runs on the family's Claude subscription.
- Which island goes there is the parent's choice: `doc/plan/08-parent-and-costs.md` › The data folder.

## Acceptance criteria

- [ ] `npm test` passes on Karel, and the game is back by itself after a reboot.
- [ ] `https://<karel>.<tailnet>.ts.net` opens the game from another device of the family, and `/vanem` does not show the "no microphone at this address" note there.
- [ ] The address does not open from outside the tailnet.
- [ ] `scripts/README.md` says how to update it.

*GitHub issue #24 — end the commit subject with* `(#24)`*.*

_From Kanban card `b59f8c53-95e4-4766-a3b7-d351176671fa`, moved to the agent list._

_GitHub issue #24 — end the commit subject with `(#24)`._
