import type { Vec3 } from '#lib/shared/save.ts';
import { getOut, wayTo } from '../drive/seats.ts';
import { hypot } from '../hypot.ts';
import { playerOf } from '../players.ts';
import { endRide } from '../ride.ts';
import type { Reason } from '../rules.ts';
import type { Player, World } from '../world.ts';
import { HOP, SLED_TICKS, sledAt } from './run.ts';

// 🛷 on the second island: up to the top of the mountain, and down it on a sledge (run.ts). There is one for everybody who comes,
// so several can go down one after the other, and a guest too.

/** Beside the sledge, at the top. */
export const TOP: Vec3 = [33, 15, 16];
const NEAR = 1.5; // blocks

/** On its way down: it can't stop there. */
export const sledding = (p: Player) => p.ride?.kind === 'sled';

/** Runs up there, and off it goes. */
export function startSled(world: World, by: string): Reason | null {
	const { voyage } = world;
	const p = playerOf(world, by);
	if (voyage?.step !== 'here') return 'notPlaying';
	if (sledding(p)) return 'riding';
	getOut(world, p);
	endRide(p);
	p.path = wayTo(world, p, TOP);
	p.target = p.path.at(-1) ?? null;
	if (!voyage.sleds.includes(by)) voyage.sleds.push(by);
	return null;
}

/** It walks somewhere else instead. */
export function stopSled({ voyage }: World, by: string) {
	if (voyage) voyage.sleds = voyage.sleds.filter((id) => id !== by);
}

/** Once a tick, after everybody has moved. */
export function tickSleds(world: World) {
	const voyage = world.voyage!;
	for (const [by, p] of world.players)
		if (sledding(p) && p.ride!.t === HOP) world.events.push({ t: 'sled', by, hop: true });
	voyage.sleds = voyage.sleds.filter((by) => {
		const p = world.players.get(by);
		if (!p || p.seat || p.ride) return false; // it does something else
		const [x, y, z] = TOP;
		if (hypot(p.pos[0] - x - 0.5, p.pos[2] - z - 0.5) > NEAR || Math.abs(p.pos[1] - y) > NEAR)
			return p.path.length > 0; // on its way, or stopped by the keys
		const [from, to] = [sledAt(0), sledAt(SLED_TICKS)];
		p.ride = { kind: 'sled', from, to, dir: [0, 0], t: 0, ticks: SLED_TICKS };
		p.path = [];
		p.target = null;
		voyage.wait = 0; // Piilu shows the way later
		world.events.push({ t: 'sled', by, hop: false });
		return false;
	});
}
