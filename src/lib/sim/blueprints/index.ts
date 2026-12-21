import type { Vec3 } from '#lib/shared/save.ts';
import { objectBox, type Box } from '../collide.ts';
import { bridge, animalPen, fenceRing, path, pool } from './ground.ts';
import { castle, house, treehouse } from './houses.ts';
import { slideTower, tower } from './towers.ts';
import type { Blueprint, Piece } from './types.ts';

// The ready-made structures a robot can build (doc/plan/01-product.md › Ready-made structures).

export type { Blueprint, Output, Piece } from './types.ts';

export const blueprints: Record<string, Blueprint> = Object.fromEntries(
	[house, treehouse, tower, bridge, pool, slideTower, fenceRing, animalPen, castle, path].map(
		(b) => [b.id, b]
	)
);

/** A build in world cells: blocks from the bottom row up, then objects, and the box around them. */
export interface Plan {
	blocks: [Vec3, number][];
	objects: Piece[];
	box: Box;
}

/** Expands a blueprint at `at`, or says why it cannot be. */
export function expand(
	id: string,
	params: unknown,
	at: Vec3
): Plan | 'unknownTemplate' | 'badParams' {
	const bp = Object.hasOwn(blueprints, id) ? blueprints[id] : undefined;
	if (!bp) return 'unknownTemplate';
	const p = bp.params.safeParse(params ?? {});
	if (!p.success) return 'badParams';
	const out = bp.generate(p.data);
	const move = ([x, y, z]: Vec3): Vec3 => [x + at[0], y + at[1], z + at[2]];
	const blocks = out.blocks
		.map(([c, b]): [Vec3, number] => [move(c), b])
		.sort(([a], [b]) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
	const objects = out.objects.map((o) => ({ ...o, at: move(o.at) }));
	const boxes = [
		...blocks.map(([c]): Box => ({ min: c, max: [c[0] + 1, c[1] + 1, c[2] + 1] })),
		...objects.map((o) => objectBox({ ...o, id: '' }))
	];
	const box: Box = {
		min: [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]))) as Box['min'],
		max: [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]))) as Box['max']
	};
	return { blocks, objects, box };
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
