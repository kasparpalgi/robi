import type { Plan as AiPlan } from '#lib/shared/plan.ts';
import { paramsOf } from '#lib/shared/plan.ts';
import type { ObjectInstance, Rot, Vec3 } from '#lib/shared/save.ts';
import { anchors, expand } from '../blueprints/index.ts';
import { defOf } from '../catalog/index.ts';
import { fits, objectBox, type Box } from '../collide.ts';
import type { Reason } from '../rules.ts';
import { cellOf } from '../path.ts';
import { rings } from '../spots.ts';
import { AIR, SIZE, WATER, blockAt, type World } from '../world.ts';
import { checkSite, type Task } from './validate.ts';

// An AI plan's build (doc/plan/05-data-models.md › The AI plan) as one task for the builder: every part
// and object laid out in world cells. The task then goes through `assignTask` like any other, so the
// simulation checks the site, Piilu brings the blocks, Kopp builds it all as one job and one ↶ takes it
// away. The plan's positions are a wish: a part stands on its own ground, and moves a little when a tree
// or another part is in the way.

type Side = 'north' | 'east' | 'south' | 'west' | 'top';
export type PlanPart = { template: string; params?: Record<string, unknown> } & (
	{ at: Vec3; attach?: undefined } | { at?: undefined; attach: { to: number; side: Side } }
);
export interface PlanBuild {
	parts: PlanPart[];
	objects?: { def: string; count: number }[]; // put round the first part
}

export const MAX_PARTS = 12;
const MAX_THINGS = 24; // objects of the plan's own; the parts bring more (30 in all)
const NUDGE = 12; // blocks a part may move from where the plan has it
const YARD = 16; // blocks from the first part to what stands round it

// A part on a side faces away from the build: a slide tower's steps start at the wall.
const TURN: Record<Side, Rot> = { east: 0, south: 1, west: 2, north: 3, top: 0 };

/** What an AI plan builds, in the shape `layOut` takes. */
export const buildOf = ({ build, objects }: Pick<AiPlan, 'build' | 'objects'>): PlanBuild => ({
	parts: build.parts.map((p) => ({
		template: p.template,
		params: paramsOf(p),
		...(p.attach === 'none' ? { at: [p.x, 0, p.z] } : { attach: { to: p.to, side: p.attach } })
	})),
	objects
});

/** The first cell above everything in a column. Water counts, so a bridge goes over the lake. */
export function surfaceAt(world: World, x: number, z: number): number {
	for (let y = SIZE[1] - 1; y > 0; y--) if (blockAt(world, x, y - 1, z) !== AIR) return y;
	return 1;
}

const moved = (box: Box, at: Vec3): Box => ({
	min: box.min.map((v, i) => v + at[i]) as Vec3,
	max: box.max.map((v, i) => v + at[i]) as Vec3
});
/** Do two boxes share a column, or stand closer than `gap` blocks? */
const close = (a: Box, b: Box, gap: number) =>
	[0, 2].every((i) => a.min[i] < b.max[i] + gap && b.min[i] < a.max[i] + gap);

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

const plain = (defId: string, at: Vec3): ObjectInstance => ({
	id: '',
	defId,
	at,
	rot: 0,
	size: 'M',
	colors: []
});

interface Placed {
	blueprint: string;
	params: object;
	at: Vec3;
	rot: Rot;
}

/** The build task with the first part's corner on a column, or why it cannot be. */
export function layOut(
	world: World,
	{ parts, objects = [] }: PlanBuild,
	[x0, , z0]: Vec3
): Task | Reason {
	if (parts.length > MAX_PARTS || parts.length + objects.length === 0) return 'badArgs';
	const placed: Placed[] = [];
	const boxes: Box[] = [];
	const bodies = [...world.players.values()].map(({ pos }): Box => {
		const [x, y, z] = cellOf(pos);
		return { min: [x, y, z], max: [x + 1, y + 2, z + 1] };
	});
	/** Is something else of the plan, or a player, in the way? */
	const taken = (box: Box) => [...bodies, ...boxes].some((b) => close(b, box, 1));
	for (const { template: blueprint, params = {}, at: hint, attach } of parts) {
		const rot = attach ? TURN[attach.side] : 0;
		const own = expand(blueprint, params, [0, 0, 0], rot);
		if (typeof own === 'string') return own;
		const [w, , d] = own.box.max;
		const free = (x: number, z: number): Vec3 | null => {
			const at: Vec3 = [x, surfaceAt(world, x + (w >> 1), z + (d >> 1)), z];
			if (taken(moved(own.box, at))) return null;
			return checkSite(world, own, at) ? null : at;
		};
		let at: Vec3 | null = null;
		if (attach) {
			if (!boxes[attach.to]) return 'badArgs'; // only an earlier part
			at = beside(boxes[attach.to], own.box, attach.side);
		} else {
			// Where the plan has it, or else anywhere near the first part.
			const search = boxes.length
				? [...rings(x0 + hint[0], z0 + hint[2], 0, NUDGE), ...rings(x0, z0, 0, YARD)]
				: [[x0 + hint[0], z0 + hint[2]] as const];
			for (const [x, z] of search) if ((at = free(x, z))) break;
		}
		if (!at) return 'noRoom';
		placed.push({ blueprint, params, at, rot });
		boxes.push(moved(own.box, at));
	}

	// The objects, one by one, on level dry ground as close to the first part as they fit.
	const [cx, cz] = boxes[0]
		? [0, 2].map((i) => Math.floor((boxes[0].min[i] + boxes[0].max[i]) / 2))
		: [x0, z0];
	const things: { def: string; at: Vec3 }[] = [];
	const wanted = objects.flatMap(({ def, count }) => Array<string>(count).fill(def));
	for (const def of wanted.slice(0, MAX_THINGS)) {
		const footprint = defOf(def)?.footprint;
		if (!footprint) return 'unknownDef';
		const level = (x: number, y: number, z: number) => {
			for (let i = 0; i < footprint[0]; i++)
				for (let k = 0; k < footprint[2]; k++)
					if (surfaceAt(world, x + i, z + k) !== y || blockAt(world, x + i, y - 1, z + k) === WATER)
						return false;
			return true;
		};
		const spot = [...rings(cx, cz, 0, YARD)].find(([x, z]) => {
			const y = surfaceAt(world, x, z);
			const obj = plain(def, [x, y, z]);
			return !taken(objectBox(obj)) && level(x, y, z) && fits(world, obj);
		});
		if (!spot) return 'noRoom';
		const at: Vec3 = [spot[0], surfaceAt(world, ...spot), spot[1]];
		things.push({ def, at });
		boxes.push(objectBox(plain(def, at)));
	}
	const [first, ...more] = placed;
	return { cap: 'build', args: { ...first, more, objects: things } };
}

/** The same build with less and less in it, for an island where it does not all fit. */
export function smaller({ parts, objects = [] }: PlanBuild): PlanBuild[] {
	const out: PlanBuild[] = [];
	for (let n = parts.length >> 1; n > 0; n >>= 1) out.push({ parts: parts.slice(0, n), objects });
	if (parts.length && objects.length) out.push({ parts: parts.slice(0, 1) });
	if (!parts.length && (objects.length > 1 || objects[0]?.count > 1))
		out.push({ parts, objects: [{ ...objects[0], count: 1 }] });
	return out;
}
