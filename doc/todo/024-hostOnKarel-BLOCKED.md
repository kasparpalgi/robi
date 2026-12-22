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

## Results

**Summary** — The game runs on Karel as a service, reachable only from Karel itself. Tailscale https is not on yet: it
needs you to sign in, and to decide who may enter.

On Karel (`~/Documents/GitHub/robi`):
- Node 26.15.1 in `~/.local/share/node`, checksum verified. The system's Node 22 is unchanged, since other services use it.
- `robotisaar.service` is installed and enabled, and lingering was already on. `HOST=127.0.0.1` was added to `.env`.
- There is no `data/` yet: which island goes there is your choice (`doc/plan/08-parent-and-costs.md` › The data folder).

**Found:** Karel's Tailscale is not a private family one. It is the machine `sentry` (`tag:sentry`) in the tailnet
`swordfish-trench.ts.net`, which also lists someone else's devices (`eusebiu-*`). Its key expired on 12 Dec 2026, so the
Tailscale address of Sentry (port 8443) is probably down too. "Inside the tailnet" is therefore not "family only".

**What is needed from you** (commands in `scripts/README.md` › On Karel):
1. Sign Karel in to Tailscale, and turn off its key expiry.
2. In the Tailscale access rules, let only the family reach port 443 of `tag:sentry`. Without this, everybody in that
   tailnet can open the game, use the AI, and set the PIN if they come first.
3. Run the `tailscale serve` line, open the address on another device, set the PIN at `/vanem`, and look that the
   "no microphone" note is gone.
4. Copy the MateBook's `data/` first if the child should continue the same island.

**Files changed** — modified `scripts/robotisaar.service` (finds the newer Node and `claude`), `scripts/README.md`,
`.env.example`, `doc/plan/08-parent-and-costs.md`, `package.json`, `package-lock.json` (0.21.1).

**Verification**
- `npm test` on Karel, Node 26, in two halves: 56 files, 894 tests, all passed. `npm run check`: 0 errors. Build: OK.
- `/` and `/vanem` answer 200 on Karel. After `kill -9` the service came back by itself.
- Port 3000 listens on 127.0.0.1 only, and does not answer at Karel's public address.
- `claude -p` answers on Karel in 3 s, called directly. A wish through the game was not tried there.
- The browser tests were not run: no page or game code changed.

**Acceptance criteria**
- [ ] Tests pass on Karel: yes. Back after a reboot: set up, but **not tested**, because a reboot would stop the other
  services on Karel.
- [ ] The https address from another device: waits for steps 1–3.
- [ ] Not open from outside the tailnet: the game's own port is closed. The https address waits for steps 1–3. Port 443 on
  Karel is also used by Docker, so check that the address shows the game and not another site.
- [x] `scripts/README.md` says how to update it.

**Deviations** — The address will be `sentry.…ts.net`, not `karel.…`: renaming the machine would break Sentry's address.
