import { myPlayer } from '#lib/me.ts';
import { pausedBy } from '#lib/sim/aside.ts';
import type { Command } from '#lib/sim/commands.ts';
import { walkTo } from '#lib/sim/rules.ts';
import { TICK_SECONDS, walk } from '#lib/sim/tick.ts';
import { inBounds, type Player, type World } from '#lib/sim/world.ts';

// On a shared island a command works only when it is back from the server, about 0.2 seconds later. The child's own
// avatar does not wait: it is drawn where it will be when the world has caught up. That is worked out anew each frame, from its true
// place and the walking commands on their way, so a mistake lasts no longer than the way.

const MOST = 20; // ticks

type Walk = Extract<Command, { t: 'steer' | 'walkTo' }>;
interface Given {
	n: number;
	at: number;
	change: Partial<Player>;
}

export function createAhead(world: World) {
	let now = 0; // ticks on this page's own clock
	let lag = 0; // how many ticks the last command was on its way
	let given: Given[] = [];

	/** Null when there is nothing to work out: it stands still, or rides (a car goes where the driver steers it, and that is not known here). */
	function look(): Player | null {
		const p = myPlayer(world);
		const waits = pausedBy(world) && world.voyage?.step !== 'here';
		if (p.ride || p.seat || waits) return null; // in football too: the ball does not run ahead, and the feet have to be where it is hit
		if (!given.length && !p.path.length && !p.steer.x && !p.steer.z && p.onGround) return null;
		const ticks = Math.min(MOST, Math.max(lag, given.length ? now - given[0].at : 0));
		const drawn: Player = { ...p, path: [...p.path], steer: { ...p.steer }, away: false };
		let next = 0;
		for (let left = Math.round(ticks); left >= 0; left--) {
			for (; given[next]?.at <= now - left; next++) {
				const { change } = given[next];
				Object.assign(drawn, structuredClone(change));
			}
			if (left) walk(world, drawn);
		}
		return drawn;
	}

	return {
		look,
		pass: (dt: number) => void (now += dt / TICK_SECONDS),
		/** This page's command number `n` is on its way. */
		give(n: number, cmd: Walk) {
			if (cmd.t === 'steer') {
				const { x, z, jump } = cmd;
				return void given.push({ n, at: now, change: { steer: { x, z, jump } } });
			}
			if (!inBounds(cmd.at)) return;
			const p = { ...(look() ?? myPlayer(world)) };
			walkTo(world, p, cmd.at);
			given.push({ n, at: now, change: { path: p.path, target: p.target } });
		},
		/** The world has carried it out. */
		heard(n: number) {
			const it = given.find((g) => g.n === n);
			if (it) lag = Math.min(MOST, now - it.at);
			given = given.filter((g) => g.n > n);
		},
		forget: () => void ((given = []), (lag = 0))
	};
}
