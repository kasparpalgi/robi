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

**Update it:**

```sh
ssh karel
export PATH=~/.local/share/node/bin:$PATH
cd ~/Documents/GitHub/robi && git pull && npm ci && npm run build && systemctl --user restart robotisaar
```

If `scripts/robotisaar.service` changed, copy it again and run `systemctl --user daemon-reload` before the restart.
Logs there: `journalctl _SYSTEMD_USER_UNIT=robotisaar.service -f` (`journalctl --user` shows nothing on Karel).

**Put https in front of it, once.** Karel's Tailscale is shared: it is the machine `sentry` (tag `tag:sentry`), it also
serves Sentry on port 8443, and other people's devices are in the same tailnet. So limit who gets in *before* the last step.

1. Sign in, keeping what Sentry needs, and open the link it prints:
   `sudo tailscale up --hostname=sentry --advertise-tags=tag:sentry --accept-dns=false`.
   In the admin console, turn off key expiry for this machine, or it signs itself out again.
2. In the admin console › Access controls, let only the family's accounts reach `tag:sentry` on port 443, and everybody
   who needs Sentry only port 8443. Rules only add access, so a rule that allows everything has to go.
3. `sudo tailscale serve --bg --https=443 3000`. Never `tailscale funnel`: that is the open internet, and the AI runs
   on the family's Claude subscription. Undo: `sudo tailscale serve --https=443 off`.
4. Open `https://sentry.swordfish-trench.ts.net` on a device with Tailscale, and set the PIN at `/vanem` straight away.
