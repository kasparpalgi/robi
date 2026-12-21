import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import type { Box } from '../collide.ts';
import { cellOf } from '../path.ts';
import { rings } from '../spots.ts';
import { AIR, SIZE, blockAt, type World } from '../world.ts';
import { checkSite } from './validate.ts';

// Where a build goes and where its robots stand.

/** Where the builder stands and where the pile of blocks goes: in front of the build. */
export function siteOf({ min, max }: Box): { stand: Vec3; pile: Vec3 } {
	const z = max[2] + 1;
	return { stand: [min[0], min[1], z], pile: [Math.min(min[0] + 2, max[0]), min[1], z] };
}

/** The first cell above everything in a column. Water counts, so a bridge goes over the lake. */
function surfaceAt(world: World, x: number, z: number): number {
	for (let y = SIZE[1] - 1; y > 0; y--) if (blockAt(world, x, y - 1, z) !== AIR) return y;
	return 1;
}

/** A build with its middle on a column of the island, and the corner it starts at. */
export function planAt(
	world: World,
	blueprint: string,
	[x, , z]: Vec3,
	rot: Rot = 0,
	params: Record<string, unknown> = {}
): { at: Vec3; plan: Plan } | null {
	const shape = expand(blueprint, params, [0, 0, 0], rot);
	if (typeof shape === 'string') return null;
	const [w, , d] = shape.box.max;
	const at: Vec3 = [x - Math.floor(w / 2), surfaceAt(world, x, z), z - Math.floor(d / 2)];
	return { at, plan: expand(blueprint, params, at, rot) as Plan };
}

/** Where the middle of a build can go: the nearest free spot to `near`, clear of the avatar. */
export function findSite(
	world: World,
	blueprint: string,
	near: Vec3,
	params: Record<string, unknown> = {}
): Vec3 | null {
	const me = cellOf(world.player.pos);
	for (const [x, z] of rings(near[0], near[2], 0, 20)) {
		const site = planAt(world, blueprint, [x, 0, z], 0, params);
		if (!site) return null;
		const { min, max } = site.plan.box;
		const onMe = me.every((v, i) => v >= min[i] - 1 && v <= max[i]);
		if (!onMe && !checkSite(world, site.plan)) return [x, site.at[1], z];
	}
	return null;
}
