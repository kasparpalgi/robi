import type { Vec3 } from '#lib/shared/save.ts';
import { inBounds, blockAt, isSolid, type World } from '#lib/sim/world.ts';

type V = readonly [number, number, number];
export interface Hit {
	dist: number; // from the ray's start, in blocks
	block: Vec3; // the solid block that was hit
	normal: Vec3; // the face that was hit: one of ±x, ±y, ±z
}

/** The first solid block along a ray, found cell by cell (Amanatides–Woo). `dir` need not be unit length. */
export function castRay(world: World, origin: V, dir: V, max = 200): Hit | null {
	const len = Math.hypot(...dir);
	if (!len) return null;
	const d = dir.map((v) => v / len);
	const cell = origin.map(Math.floor);
	const step = d.map((v) => Math.sign(v));
	const next = d.map((v, i) => (v === 0 ? Infinity : (cell[i] + (v > 0 ? 1 : 0) - origin[i]) / v));
	const delta = d.map((v) => (v === 0 ? Infinity : Math.abs(1 / v)));
	let dist = 0;
	let axis = -1;
	while (dist <= max) {
		if (axis >= 0 && isSolid(blockAt(world, cell[0], cell[1], cell[2]))) {
			const normal: [number, number, number] = [0, 0, 0];
			normal[axis] = -step[axis];
			return { dist, block: cell as unknown as Vec3, normal };
		}
		axis = next.indexOf(Math.min(...next));
		dist = next[axis];
		next[axis] += delta[axis];
		cell[axis] += step[axis];
	}
	return null;
}

/**
 * The cell the avatar should walk to for a tap along this ray: on top of the block that was hit, or
 * beside it where its side was. Nothing for the sea floor or the sky.
 */
export function pickCell(world: World, origin: V, dir: V): Vec3 | null {
	const hit = castRay(world, origin, dir);
	if (!hit) return null;
	const at = hit.block.map((v, i) => v + hit.normal[i]) as unknown as Vec3;
	return inBounds(at) && at[1] >= 2 ? at : null;
}
