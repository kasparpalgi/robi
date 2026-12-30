import { P1 } from '#lib/shared/save.ts';
import { getOut } from './drive/seats.ts';
import { cellOf } from './path.ts';
import { mateOf, newPlayer, playerOf } from './players.ts';
import { flatSpot } from './spots.ts';
import type { Player, World } from './world.ts';

// Players come to the island and go. The server says when (server/turns.ts).

/** Free ground near a player: the first one, if nobody else is named. */
export function besideFirst(world: World, id = P1): Player['pos'] {
	const near = playerOf(world, id).pos;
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
	const mate = world.players.get(mateOf(id));
	if (mate) mate.away = false;
}

/**
 * A second one plays at the computer of the player `by`, or no more (null). One who is there already comes beside it again:
 * they have only one picture between them.
 */
export function pair(world: World, by: string, face: Player['avatar'] | null) {
	const id = mateOf(by);
	const old = world.players.get(id);
	if (old) getOut(world, old);
	world.players.delete(id);
	if (!face) return;
	const mate = { ...newPlayer(besideFirst(world, by)), hat: old?.hat ?? 0, jam: old?.jam ?? 0 };
	world.players.set(id, { ...mate, avatar: face });
}

/** The first player, whose island it is, sleeps where it stands. Anybody else leaves nothing behind. Whoever sat beside them keeps the car. */
export function part(world: World, id: string) {
	const p = world.players.get(id);
	if (p) getOut(world, p);
	pair(world, id, null);
	if (id === P1) playerOf(world, P1).away = true;
	else world.players.delete(id);
}
