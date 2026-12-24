import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import type { Box } from '../collide.ts';
import { cellOf } from '../path.ts';
import { anyone } from '../players.ts';
import { rings } from '../spots.ts';
import type { World } from '../world.ts';
import { layOut, surfaceAt, type PlanBuild } from './planToJobs.ts';
import { checkSite, parseTask, type Task } from './validate.ts';

// Where a build goes and where its robots stand.

/** Where the builder stands and where the pile of blocks goes: in front of the build. */
export function siteOf({ min, max }: Box): { stand: Vec3; pile: Vec3 } {
	const z = max[2] + 1;
	return { stand: [min[0], min[1], z], pile: [Math.min(min[0] + 2, max[0]), min[1], z] };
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

/** Is somebody inside a box, or right beside it? */
const onSomebody = (world: World, { min, max }: Box) =>
	anyone(world, (pos) => cellOf(pos).every((v, i) => v >= min[i] - 1 && v <= max[i]));

/** Where the middle of a build can go: the nearest free spot to `near`, clear of the players. */
export function findSite(
	world: World,
	blueprint: string,
	near: Vec3,
	params: Record<string, unknown> = {}
): Vec3 | null {
	for (const [x, z] of rings(near[0], near[2], 0, 20)) {
		const site = planAt(world, blueprint, [x, 0, z], 0, params);
		if (!site) return null;
		if (!onSomebody(world, site.plan.box) && !checkSite(world, site.plan))
			return [x, site.at[1], z];
	}
	return null;
}

const TRIES = 8; // spots where the first part fits and the rest does not, before it gives up
const APART = 3; // blocks between them

/** An AI plan's build with the corner of its first part as near to `near` as it all fits: its task and its shape. */
export function findPlanSite(
	world: World,
	build: PlanBuild,
	near: Vec3
): { task: Task; plan: Plan } | null {
	const start = { parts: build.parts.slice(0, 1) };
	const failed: [number, number][] = [];
	for (const [x, z] of rings(near[0], near[2], 0, 20)) {
		if (failed.some(([fx, fz]) => Math.abs(fx - x) < APART && Math.abs(fz - z) < APART)) continue;
		if (start.parts.length && typeof layOut(world, start, [x, 0, z]) === 'string') continue;
		const laid = layOut(world, build, [x, 0, z]);
		if (typeof laid !== 'string') {
			const parsed = parseTask(laid);
			if (typeof parsed !== 'string' && parsed.plan && !checkSite(world, parsed.plan))
				return { task: laid, plan: parsed.plan };
		}
		// The child waits, and the game stands still meanwhile: a few spots, well apart.
		if (failed.push([x, z]) === TRIES) return null;
	}
	return null;
}
