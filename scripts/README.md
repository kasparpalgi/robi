# Starting the game by itself

On the home server, once (Node 26; if the system's is older, unpack one from nodejs.org into `~/.local/share/node`,
which the service looks in first):

```sh
npm install && npm run build
mkdir -p ~/.config/systemd/user
cp scripts/robotisaar.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now robotisaar
loginctl enable-linger "$USER"   # also start at boot, before anyone logs in
```

The game is then at `http://<server>:3000`. After `git pull`, run `npm run build` and
`systemctl --user restart robotisaar`. Logs: `journalctl --user -u robotisaar -f`.
The parent area is `/vanem` (the first visit sets the PIN).

## On Karel, for the family, over https

The game runs on Karel (`ssh karel`, `~/Documents/GitHub/robi`) as the service above, with its own Node in
`~/.local/share/node`. `HOST=127.0.0.1` in `.env` there means that only Karel itself and Tailscale can reach it.
The address is `https://sentry.swordfish-trench.ts.net:10000`.

**Update it by hand:**

```sh
ssh karel
export PATH=~/.local/share/node/bin:$PATH
cd ~/Documents/GitHub/robi && git pull && npm ci && npm run build && systemctl --user restart robotisaar
```

If `scripts/robotisaar.service` changed, copy it again and run `systemctl --user daemon-reload` before the restart.
Logs there: `journalctl _SYSTEMD_USER_UNIT=robotisaar.service -f` (`journalctl --user` shows nothing on Karel).

**It updates itself.** `scripts/update.sh` looks at `main` every two minutes, builds a new game beside the running one, swaps it in (about 5 seconds
of silence) and puts the old one back if the new one doesn't answer. Changes in `doc/` and `*.md` only are skipped. Set up once:

```sh
cp scripts/robotisaar-update.* ~/.config/systemd/user/
systemctl --user daemon-reload && systemctl --user enable --now robotisaar-update.timer
```

Look: `cat data/deployed` (the commit that is running), `journalctl _SYSTEMD_USER_UNIT=robotisaar-update.service`. A build that failed is tried again in an hour.
Stop it: `systemctl --user disable --now robotisaar-update.timer`.

**🛠️ (an older child changes the game)** needs `MAKER_REPO=kasparpalgi/robi` in `.env`, `gh` signed in, and Claude signed in
(`claude auth login`), all as the user who runs the game. Then the parent ticks it for the child at `/vanem`.

**Who gets in.** The address is on the open internet, so that a friend without Tailscale can race. A device has to open a
secret link once (`src/lib/server/gate.ts`): the family's opens the whole game, a guest's only looking and racing, with no AI, no
building and no `/vanem` (and playing along on the child's island, if the parent allows it there). Both are at `/vanem` › Kutsu mängima, on Karel and on a computer that has `FAMILY_LINK` and `GUEST_LINK` in
its `.env` (the MateBook). The keys are made on Karel:

```sh
cd ~/Documents/GitHub/robi && (umask 077; echo "FAMILY_KEY=$(openssl rand -hex 24)"; echo "GUEST_KEY=$(openssl rand -hex 24)") >> .env
systemctl --user restart robotisaar
echo "https://sentry.swordfish-trench.ts.net:10000/tere/$(grep ^FAMILY_KEY .env | cut -d= -f2)"
```

To shut everybody out, change the keys and restart, and mend the links on the MateBook.

**Put https in front of it, once.** Karel's Tailscale is shared: it is the machine `sentry` (tag `tag:sentry`), and it also
serves Sentry on port 8443. Port 443 is no good for the game: Docker sends it to LiveKit before Tailscale sees it.

1. Sign in, keeping what Sentry needs, and open the link it prints:
   `sudo tailscale up --hostname=sentry --advertise-tags=tag:sentry --accept-dns=false`.
   The admin console › Machines must say "Expiry disabled" for it, or it signs itself out again.
2. In the admin console › Access controls: `"nodeAttrs": [{"target": ["tag:sentry"], "attr": ["funnel"]}]`, and port 10000 of
   `tag:sentry` for `tag:ci` (the Mac mini). A device in the tailnet uses the direct way, so these rules count for it.
3. **Only with both keys in `.env`:** `curl -i localhost:3000` must say 401. Then
   `sudo tailscale funnel --bg --https=10000 3000`. Undo: `sudo tailscale funnel --https=10000 off`.
4. Open the family's link, and set the PIN at `/vanem`.
