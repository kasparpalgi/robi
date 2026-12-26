import { Raycaster, Vector3 } from 'three';
import { animalsHere } from '#lib/sim/animals.ts';
import type { ObjectInstance, RobotId, Vec3 } from '#lib/shared/save.ts';
import { defOf } from '#lib/sim/catalog/index.ts';
import { objectBox, type Box } from '#lib/sim/collide.ts';
import { laneBox } from '#lib/sim/course.ts';
import { KING, dirtyFor } from '#lib/sim/quest/wash.ts';
import type { Race } from '#lib/sim/race.ts';
import { SAND, inBounds, blockAt, isSolid, type World } from '#lib/sim/world.ts';
import { mount } from './objects.ts';
import { buildBody } from './parts.ts';
import { SURFACE } from './sea/parts.ts';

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

/**
 * The cell a boat should go to for a tap along this ray: where it meets the surface of the sea, or the nearest
 * water in the boat's own lane. So every tap in the speedboat race goes somewhere, also one on an island or the sky.
 * And in the rally to the road in the car's own lane.
 */
export function pickSea(world: World, race: Race, [ox, oy, oz]: V, [dx, dy, dz]: V): Vec3 {
	const { min, max } = laneBox(race, 0);
	const y = race.at[1];
	const far = 100 / (Math.hypot(dx, dy, dz) || 1);
	const surface = race.game.car ? 0 : SURFACE; // a road is on the ground
	const t = dy < 0 ? Math.min(far, Math.max(0, (y + surface - oy) / dy)) : far;
	const into = (v: number, i: 0 | 2) => Math.min(max[i] - 1, Math.max(min[i], Math.floor(v)));
	const [x, z] = [into(ox + dx * t, 0), into(oz + dz * t, 2)];
	const middle = race.at[2] + race.game.depth / 2;
	const shore = (row: number) => blockAt(world, min[0], y, row) === SAND;
	let row = z;
	while (shore(row) && row !== Math.floor(middle)) row += row < middle ? 1 : -1;
	return [x, y, row];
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

/** Is a part of the object drawn on this ray? Its box is wider than what one sees: a swing is mostly air. */
function drawnOn(obj: ObjectInstance, origin: V, dir: V): boolean {
	const def = defOf(obj.defId);
	if (!def) return false;
	const { root } = mount(obj, buildBody(def, obj.colors, obj.state));
	root.updateMatrixWorld();
	return (
		new Raycaster(new Vector3(...origin), new Vector3(...dir)).intersectObject(root).length > 0
	);
}

/**
 * The id of the nearest box a ray hits before it reaches a block. Where it goes through several, the first
 * one that is seen there: a tap between the posts of a swing is for what stands behind it.
 */
function nearest(world: World, origin: V, dir: V, boxes: [string, Box][], max = 200) {
	const len = Math.hypot(...dir);
	if (!len) return null;
	const d = dir.map((v) => v / len) as unknown as V;
	const end = castRay(world, origin, dir, max)?.dist ?? max;
	const hits = boxes
		.map(([id, box]) => ({ id, t: enters(origin, d, box.min, box.max) ?? Infinity }))
		.filter(({ t }) => t <= end)
		.sort((a, b) => a.t - b.t);
	const seen = ({ id }: { id: string }) => {
		const obj = world.objects.get(id);
		return !obj || drawnOn(obj, origin, d);
	};
	return ((hits.length > 1 && hits.find(seen)) || hits[0])?.id ?? null;
}
const objectBoxes = (world: World) =>
	[...world.objects.values()].map((o): [string, Box] => [o.id, objectBox(o)]);

/** The nearest object a ray hits before it reaches a block: by its footprint, so that small fingers hit it too. */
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

/** What the player `by` can wash under a ray, or a friend that is clean already. The boxes are wide: small fingers, and it moves. */
export function pickAnimal(world: World, by: string, origin: V, dir: V): string | null {
	const friends = animalsHere(world)
		.filter((a) => a.kind !== 'hen' && a.kind !== 'frog')
		.map(({ id, pos }) => ({ id, pos }));
	const boxes = [...friends, ...dirtyFor(world, by)].map(
		({ id, pos: [x, y, z] }): [string, Box] => {
			const [wide, tall] = id === KING ? [1.6, 3.2] : [0.8, 1.6];
			return [id, { min: [x - wide, y, z - wide], max: [x + wide, y + tall, z + wide] }];
		}
	);
	const id = nearest(world, origin, dir, [...boxes, ...objectBoxes(world)]);
	return boxes.some(([one]) => one === id) ? id : null;
}
