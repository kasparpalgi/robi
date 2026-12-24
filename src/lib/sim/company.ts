import { P1 } from '#lib/shared/save.ts';
import { cellOf } from './path.ts';
import { newPlayer, playerOf } from './players.ts';
import { flatSpot } from './spots.ts';
import type { World } from './world.ts';

// Players come to the island and go. The server says when (server/turns.ts).

/** Puts a player beside the first one. One who comes back stands where it was. */
export function join(world: World, id: string, look?: number, color?: number) {
	const back = world.players.get(id);
	if (!back) {
		const near = playerOf(world, P1).pos;
		const spot = flatSpot(world, 1, 1, cellOf(near));
		world.players.set(id, newPlayer(spot ? [spot[0] + 0.5, spot[1], spot[2] + 0.5] : [...near]));
	}
	const p = playerOf(world, id);
	Object.assign(p, { away: false, steer: { x: 0, z: 0, jump: false }, path: [], target: null }); // no key is held any more
	if (look !== undefined && color !== undefined) p.avatar = { look, color };
}

/** The first player, whose island it is, sleeps where it stands. Anybody else leaves nothing behind. */
export function part(world: World, id: string) {
	if (id === P1) playerOf(world, P1).away = true;
	else world.players.delete(id);
}
