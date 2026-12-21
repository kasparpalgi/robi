import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { anchors, expand } from '../blueprints/index.ts';
import type { Box } from '../collide.ts';
import type { Reason } from '../rules.ts';
import type { Task } from './validate.ts';

// An AI plan's build (doc/plan/05-data-models.md › Plan) as one task for the builder: every part
// laid out in world cells, the first as the build and the rest as its `more`. The task then goes
// through `assignTask` like any other, so the simulation checks the site, Piilu brings the blocks,
// Kopp builds it all as one job and one ↶ takes it away.

type Side = 'north' | 'east' | 'south' | 'west' | 'top';
export type PlanPart = { template: string; params?: Record<string, unknown> } & (
	{ at: Vec3; attach?: undefined } | { at?: undefined; attach: { to: number; side: Side } }
);
export interface PlanBuild {
	name?: string;
	parts: PlanPart[];
}

export const MAX_PARTS = 12;

// A part on a side faces away from the build: a slide tower's steps start at the wall.
const TURN: Record<Side, Rot> = { east: 0, south: 1, west: 2, north: 3, top: 0 };

/** Where a part of size `own` goes on `side` of `to`: touching it, in the middle of that side. */
function beside(to: Box, own: Box, side: Side): Vec3 {
	const a = anchors(to)[side];
	const mid = (i: number) => a[i] - Math.floor((own.min[i] + own.max[i]) / 2);
	const y = a[1] - own.min[1];
	if (side === 'east') return [a[0] - own.min[0], y, mid(2)];
	if (side === 'west') return [a[0] + 1 - own.max[0], y, mid(2)];
	if (side === 'south') return [mid(0), y, a[2] - own.min[2]];
	if (side === 'north') return [mid(0), y, a[2] + 1 - own.max[2]];
	return [mid(0), y, mid(2)];
}

/** The build task for a plan put down at `origin` (the spot the child chose), or why it cannot be. */
export function planTask(build: PlanBuild, origin: Vec3): Task | Reason {
	if (!build.parts.length || build.parts.length > MAX_PARTS) return 'badArgs';
	const placed: { blueprint: string; params: object; at: Vec3; rot: Rot; box: Box }[] = [];
	for (const part of build.parts) {
		const { template: blueprint, params = {} } = part;
		const side = part.attach?.side;
		const rot = side ? TURN[side] : 0;
		const own = expand(blueprint, params, [0, 0, 0], rot);
		if (typeof own === 'string') return own;
		let at: Vec3;
		if (part.attach) {
			const to = placed[part.attach.to];
			if (!to) return 'badArgs'; // only an earlier part
			at = beside(to.box, own.box, part.attach.side);
		} else at = [0, 1, 2].map((i) => origin[i] + part.at[i]) as Vec3;
		const box = {
			min: own.box.min.map((v, i) => v + at[i]) as Vec3,
			max: own.box.max.map((v, i) => v + at[i]) as Vec3
		};
		placed.push({ blueprint, params, at, rot, box });
	}
	const [first, ...more] = placed.map(({ box: _, ...p }) => p);
	return { cap: 'build', args: { ...first, more } };
}
