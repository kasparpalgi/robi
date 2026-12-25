#!/usr/bin/env bash
# Brings the newest game on `main` to this server: builds it beside the running one, swaps it in, and puts the old one
# back when the new one doesn't answer. robotisaar-update.timer runs it every two minutes (scripts/README.md).
set -euo pipefail

main() {
	cd "$(dirname "$(readlink -f "$0")")/.."
	mkdir -p data
	exec 9>data/.update.lock
	flock -n 9 || exit 0

	git fetch -q origin main
	local new old
	new=$(git rev-parse origin/main)
	old=$(cat data/deployed 2>/dev/null || true)
	[ "$new" != "$old" ] || exit 0
	if [ -n "$old" ] && git diff --quiet "$old" "$new" -- . ':!doc' ':!*.md'; then
		echo "$new" >data/deployed # only words changed
		exit 0
	fi
	# One that has failed is tried again in an hour, or when there is a newer one.
	if [ "$(cat data/update-failed 2>/dev/null)" = "$new" ] && [ -n "$(find data/update-failed -mmin -60)" ]; then exit 0; fi
	echo "$new" >data/update-failed

	next=$(mktemp -d "$HOME/.robotisaar-next.XXXXXX") # on the same disk, so that mv is one step
	trap 'rm -rf "$next"' EXIT
	git archive "$new" | tar -x -C "$next"
	(cd "$next" && nice npm ci --no-audit --no-fund && nice npm run build)

	mkdir "$next/old"
	swap "$next" . "$next/old"
	if answers; then
		echo "$new" >data/deployed
		rm data/update-failed
		echo "The game is now $(git log -1 --format='%h %s' "$new")"
	else
		echo "The new game does not answer: back to the old one" >&2
		mkdir "$next/bad"
		swap "$next/old" . "$next/bad"
		exit 1
	fi
}

# swap <from> <to> <where the ones there go>, while the game is stopped: a running server would mix the two.
swap() {
	systemctl --user stop robotisaar
	local part
	for part in build node_modules; do
		[ ! -e "$2/$part" ] || mv "$2/$part" "$3/"
		mv "$1/$part" "$2/"
	done
	systemctl --user start robotisaar
}

# 200, or 401 with a FAMILY_KEY (src/lib/server/gate.ts).
answers() {
	local code
	for _ in $(seq 20); do
		sleep 1
		code=$(curl -s -o /dev/null -m 5 -w '%{http_code}' "http://127.0.0.1:${PORT:-3000}/" || true)
		case $code in 200 | 401) return 0 ;; esac
	done
	return 1
}

main "$@"
exit # git may replace this file while it runs
