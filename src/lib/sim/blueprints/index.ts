import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { objectBox, type Box } from '../collide.ts';
import { bridge, animalPen, cones, fenceRing, path, pool, puddle, ramp } from './ground.ts';
import { castle, house, treehouse } from './houses.ts';
import { slideTower, tower } from './towers.ts';
import type { Blueprint, Output, Piece } from './types.ts';

// The ready-made structures a robot can build (doc/plan/01-product.md › Ready-made structures).

export type { Blueprint, Output, Piece } from './types.ts';

export const blueprints: Record<string, Blueprint> = Object.fromEntries(
	[
		...[house, treehouse, tower, bridge, pool, slideTower, fenceRing, animalPen, castle, path],
		...[ramp, cones, puddle] // for the car (sim/drive/tricks.ts)
	].map((b) => [b.id, b])
);

/** A build in world cells: blocks from the bottom row up, then objects, and the box around them. */
export interface Plan {
	blocks: [Vec3, number][];
	objects: Piece[];
	box: Box;
}

function boxOf({ blocks, objects }: Output): Box {
	const boxes = [
		...blocks.map(([c]): Box => ({ min: c, max: [c[0] + 1, c[1] + 1, c[2] + 1] })),
		...objects.map((o) => objectBox({ ...o, id: '' }))
	];
	return {
		min: [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]))) as Box['min'],
		max: [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]))) as Box['max']
	};
}

/** The same build a quarter turn on, the way an object turns with its `rot`. */
function turned(out: Output): Output {
	const depth = boxOf(out).max[2];
	return {
		blocks: out.blocks.map(([[x, y, z], b]) => [[depth - 1 - z, y, x], b]),
		objects: out.objects.map((o) => {
			const { min, max } = objectBox({ ...o, id: '' });
			return { ...o, at: [depth - max[2], min[1], min[0]], rot: ((o.rot + 1) % 4) as Rot };
		})
	};
}

/** Expands a blueprint at `at`, turned `rot` quarter turns, or says why it cannot be. */
export function expand(
	id: string,
	params: unknown,
	at: Vec3,
	rot: Rot = 0
): Plan | 'unknownTemplate' | 'badParams' {
	const bp = Object.hasOwn(blueprints, id) ? blueprints[id] : undefined;
	if (!bp) return 'unknownTemplate';
	const p = bp.params.safeParse(params ?? {});
	if (!p.success) return 'badParams';
	let out = bp.generate(p.data);
	for (let i = 0; i < rot; i++) out = turned(out);
	const move = ([x, y, z]: Vec3): Vec3 => [x + at[0], y + at[1], z + at[2]];
	const blocks = out.blocks
		.map(([c, b]): [Vec3, number] => [move(c), b])
		.sort(([a], [b]) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
	const objects = out.objects.map((o) => ({ ...o, at: move(o.at) }));
	return { blocks, objects, box: boxOf({ blocks, objects }) };
}

/** Where to attach more to a build: the middle of each side at ground level, and the middle of its top. */
export function anchors({
	min,
	max
}: Box): Record<'north' | 'east' | 'south' | 'west' | 'top', Vec3> {
	const [cx, cz] = [Math.floor((min[0] + max[0]) / 2), Math.floor((min[2] + max[2]) / 2)];
	return {
		north: [cx, min[1], min[2] - 1],
		south: [cx, min[1], max[2]],
		west: [min[0] - 1, min[1], cz],
		east: [max[0], min[1], cz],
		top: [cx, max[1], cz]
	};
}
