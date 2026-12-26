import type { Vec3 } from '#lib/shared/save.ts';
import { search } from './path.ts';
import type { World } from './world.ts';

/**
 * A child's way to a place: walking, or over an edge when there is no other way (off its own tower). Falling hurts nobody.
 * It falls only to where there is more room to walk than up here, so a tap never drops it into a hole it can't walk out of.
 */
export function wayDown(world: World, from: Vec3, to: Vec3): Vec3[] {
	const walk = search(world, from, to);
	if (walk.there) return walk.path;
	const { path } = search(world, from, to, undefined, undefined, true);
	const end = path.at(-1);
	return end && search(world, end, from).room > walk.room ? path : walk.path;
}
