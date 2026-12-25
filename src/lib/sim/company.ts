import { P1 } from '#lib/shared/save.ts';
import { getOut } from './drive/seats.ts';
import { cellOf } from './path.ts';
import { newPlayer, playerOf } from './players.ts';
import { flatSpot } from './spots.ts';
import type { Player, World } from './world.ts';

// Players come to the island and go. The server says when (server/turns.ts).

/** Free ground near the first player. */
export function besideFirst(world: World): Player['pos'] {
	const near = playerOf(world, P1).pos;
	const spot = flatSpot(world, 1, 1, cellOf(near));
	return spot ? [spot[0] + 0.5, spot[1], spot[2] + 0.5] : [...near];
}

/** Puts a player beside the first one. One who comes back stands where it was. */
export function join(world: World, id: string, look?: number, color?: number) {
	const back = world.players.get(id);
	if (!back) {
		world.players.set(id, newPlayer(besideFirst(world)));
	}
	const p = playerOf(world, id);
	Object.assign(p, { away: false, steer: { x: 0, z: 0, jump: false }, path: [], target: null }); // no key is held any more
	if (look !== undefined && color !== undefined) p.avatar = { look, color };
}

/** The first player, whose island it is, sleeps where it stands. Anybody else leaves nothing behind. Whoever sat beside them keeps the car. */
export function part(world: World, id: string) {
	const p = world.players.get(id);
	if (p) getOut(world, p);
	if (id === P1) playerOf(world, P1).away = true;
	else world.players.delete(id);
}
