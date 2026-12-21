import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { objectBox, type Box } from '#lib/sim/collide.ts';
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

/** How far along a ray it enters a box (a slab test), or null if it misses. */
function enters(origin: V, dir: V, min: V, max: V): number | null {
	let [near, far] = [0, Infinity];
	for (let i = 0; i < 3; i++) {
		if (dir[i] === 0) {
			if (origin[i] < min[i] || origin[i] > max[i]) return null;
			continue;
		}
		const [a, b] = [(min[i] - origin[i]) / dir[i], (max[i] - origin[i]) / dir[i]];
		near = Math.max(near, Math.min(a, b));
		far = Math.min(far, Math.max(a, b));
	}
	return near <= far ? near : null;
}

/** The id of the nearest box a ray hits before it reaches a block. */
function nearest(world: World, origin: V, dir: V, boxes: [string, Box][], max = 200) {
	const len = Math.hypot(...dir);
	if (!len) return null;
	const d = dir.map((v) => v / len) as unknown as V;
	let best: [number, string] | null = null;
	for (const [id, box] of boxes) {
		const t = enters(origin, d, box.min, box.max);
		if (t !== null && t <= max && (!best || t < best[0])) best = [t, id];
	}
	if (!best) return null;
	const block = castRay(world, origin, dir, max);
	return block && block.dist < best[0] ? null : best[1];
}
const objectBoxes = (world: World) =>
	[...world.objects.values()].map((o): [string, Box] => [o.id, objectBox(o)]);

/** The nearest object a ray hits before it reaches a block, by its footprint. */
export const pickObject = (world: World, origin: V, dir: V): string | null =>
	nearest(world, origin, dir, objectBoxes(world));

/** The robot a ray hits first, if no block or object is in front of it. */
export function pickRobot(world: World, origin: V, dir: V): RobotId | null {
	const robots = world.robots.map(({ id, pos: [x, y, z] }): [string, Box] => [
		id,
		{ min: [x - 0.5, y, z - 0.5], max: [x + 0.5, y + 1.6, z + 0.5] }
	]);
	const id = nearest(world, origin, dir, [...robots, ...objectBoxes(world)]);
	return world.robots.find((r) => r.id === id)?.id ?? null;
}
