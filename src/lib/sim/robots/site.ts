import type { Vec3 } from '#lib/shared/save.ts';
import { expand } from '../blueprints/index.ts';
import type { Box } from '../collide.ts';
import { cellOf } from '../path.ts';
import type { World } from '../world.ts';
import { checkSite } from './validate.ts';
import { groundAt } from './walk.ts';

// Where a build goes and where its robots stand.

/** Where the builder stands and where the pile of blocks goes: in front of the build. */
export function siteOf({ min, max }: Box): { stand: Vec3; pile: Vec3 } {
	const z = max[2] + 1;
	return { stand: [min[0], min[1], z], pile: [Math.min(min[0] + 2, max[0]), min[1], z] };
}

/** The nearest free spot for a build round `near`, on the ground and clear of the avatar. */
export function findSite(
	world: World,
	blueprint: string,
	params: unknown,
	near: Vec3
): Vec3 | null {
	const me = cellOf(world.player.pos);
	for (let r = 2; r <= 20; r++)
		for (let dx = -r; dx <= r; dx++)
			for (const dz of Math.abs(dx) === r ? range(-r, r) : [-r, r]) {
				const [x, z] = [near[0] + dx, near[2] + dz];
				const at: Vec3 = [x, groundAt(world, x, z), z];
				const plan = expand(blueprint, params, at);
				if (typeof plan === 'string') return null;
				const { min, max } = plan.box;
				const onMe = me.every((v, i) => v >= min[i] - 1 && v <= max[i]);
				if (!onMe && !checkSite(world, plan)) return at;
			}
	return null;
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
