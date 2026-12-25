import { P1, type Vec3 } from '#lib/shared/save.ts';
import { islandNow, putBack, stand, type Before } from './aside.ts';
import type { Command } from './commands.ts';
import { besideFirst } from './company.ts';
import { getOut } from './drive/seats.ts';
import { placeField } from './match/field.ts';
import { playerOf } from './players.ts';
import { endRide } from './ride.ts';
import { drop } from './robots/orders.ts';
import type { Player, World } from './world.ts';

// What is laid over the shared island for everybody on it: football (match/) and tag (tag/). Every page runs it. The rest
// of the island waits meanwhile, and afterwards it is exactly as it was.

/** The commands that always work meanwhile, besides the game's own. The others would change the island. */
export const ALWAYS = [
	...(['walkTo', 'steer', 'chooseAvatar', 'wear'] as const),
	...(['join', 'away', 'part', 'bedtime'] as const)
] satisfies Command['t'][];

/** Everybody stops where they are. Returns the island as it is, and the corner of a place for the field near the player `by`. */
export function pause(world: World, by: string): { before: Before; at: Vec3 } {
	for (const p of world.players.values()) {
		endRide(p);
		getOut(world, p);
		stand(p);
	}
	const before = islandNow(world);
	const at = placeField(world, playerOf(world, by).pos);
	for (const r of world.robots) drop(r);
	return { before, at };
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
