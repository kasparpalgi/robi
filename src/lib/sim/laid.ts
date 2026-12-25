import { P1 } from '#lib/shared/save.ts';
import { islandNow, putBack, stand, type Before } from './aside.ts';
import type { Command } from './commands.ts';
import { besideFirst } from './company.ts';
import { getOut } from './drive/seats.ts';
import { endRide } from './ride.ts';
import { drop } from './robots/orders.ts';
import type { Player, World } from './world.ts';

// What is laid over the shared island for everybody on it: football (match/), tag (tag/) and the second island (voyage/). Every
// page runs it. The island itself waits meanwhile, and afterwards it is exactly as it was.

/** The commands that always work meanwhile, besides the game's own. The others would change the island. */
export const ALWAYS = [
	...(['walkTo', 'steer', 'chooseAvatar', 'wear'] as const),
	...(['join', 'away', 'part', 'bedtime'] as const)
] satisfies Command['t'][];

/** Everybody stops where they are. Returns the island as it is. */
export function pause(world: World): Before {
	for (const p of world.players.values()) {
		endRide(p);
		getOut(world, p);
		stand(p);
	}
	const before = islandNow(world);
	for (const r of world.robots) drop(r);
	return before;
}

/** The island as it is without the game. Who has come meanwhile stands where the first player stood. */
export function without(world: World, before: Before): Before {
	const { pos } = before.players.get(P1)!;
	const players = new Map(
		[...world.players].map(([id, { away, avatar, hat, ...now }]) => {
			const then = before.players.get(id) ?? { ...now, pos: [...pos] as Player['pos'] };
			return [id, { ...then, away, avatar, hat }];
		})
	);
	return { ...before, players };
}

/** The island goes on. */
export function goOn(world: World, before: Before) {
	putBack(world, without(world, before));
	for (const [id, p] of world.players) if (!before.players.has(id)) p.pos = besideFirst(world);
}
