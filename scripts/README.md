# Starting the game by itself

On the home server, once:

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
