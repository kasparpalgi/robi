import type { ObjectInstance } from '#lib/shared/save.ts';
import { defOf } from './catalog/index.ts';
import { hypot } from './hypot.ts';
import { SIZE, blockAt, isSolid, type World } from './world.ts';

// Box collision on the block grid: the avatar against solid blocks and objects, and whether an
// object fits where it is put. Every box is axis-aligned and measured in blocks.

type V = [number, number, number];
export interface Box {
	min: V;
	max: V;
}
/** The box of one block. */
export const cellBox = ([x, y, z]: V): Box => ({ min: [x, y, z], max: [x + 1, y + 1, z + 1] });
export const WIDEST = 8; // no object is wider (catalog.test.ts)
/** Objects that are not in the way. */
type Skip = (o: ObjectInstance) => boolean;
const EPS = 1e-6; // boxes that only touch do not collide

/** The space an object takes: its footprint from `at`, with x and z swapped by a quarter turn. */
export function objectBox(obj: ObjectInstance): Box {
	const [fx, fy, fz] = defOf(obj.defId)?.footprint ?? [1, 1, 1];
	const [w, d] = obj.rot % 2 ? [fz, fx] : [fx, fz];
	const [x, y, z] = obj.at;
	return { min: [x, y, z], max: [x + w, y + fy, z + d] };
}

const NEAR = 4; // blocks from the object that the avatar must be for a ride

/** Does the tap work from here? Rides need the avatar close, the rest work from anywhere. */
export function reaches({ pos }: Pick<Body, 'pos'>, obj: ObjectInstance): boolean {
	const { min, max } = objectBox(obj);
	const [px, py, pz] = pos;
	const dx = Math.max(min[0] - px, 0, px - max[0]);
	const dz = Math.max(min[2] - pz, 0, pz - max[2]);
	return hypot(dx, dz) <= NEAR && Math.abs(py - min[1]) <= 4;
}

/** A point given in an object's own footprint (before it is turned), as a point in the world. */
export function toWorld(obj: ObjectInstance, [px, py, pz]: readonly number[]): V {
	const [fx, , fz] = defOf(obj.defId)?.footprint ?? [1, 1, 1];
	let [x, z, w, d] = [px, pz, fx, fz];
	for (let i = 0; i < obj.rot; i++) [x, z, w, d] = [d - z, x, d, w]; // a quarter turn about the footprint
	return [obj.at[0] + x, obj.at[1] + py, obj.at[2] + z];
}

/** What is solid: the def's boxes (the whole footprint if it has none), and its `shut` ones while state.on is off. */
export function solidBoxes(obj: ObjectInstance): Box[] {
	const def = defOf(obj.defId);
	if (!def?.boxes && !def?.shut) return [objectBox(obj)];
	const [fx, fy, fz] = def.footprint;
	const local = [
		...(def.boxes ?? [[0, 0, 0, fx, fy, fz] as const]),
		...(obj.state?.on ? [] : (def.shut ?? []))
	];
	return local.map(([x0, y0, z0, x1, y1, z1]) => {
		const [a, b] = [toWorld(obj, [x0, y0, z0]), toWorld(obj, [x1, y1, z1])];
		return {
			min: [0, 1, 2].map((i) => Math.min(a[i], b[i])) as V,
			max: [0, 1, 2].map((i) => Math.max(a[i], b[i])) as V
		};
	});
}

const overlap = (a: Box, b: Box) =>
	[0, 1, 2].every((i) => a.min[i] < b.max[i] - EPS && b.min[i] < a.max[i] - EPS);

/** Does the box touch a solid block, an object (unless `skip` says so), or the grid's sides or floor? */
export function blocked(world: World, box: Box, skip?: Skip): boolean {
	const [x0, y0, z0] = box.min.map((v) => Math.floor(v + EPS));
	const [x1, y1, z1] = box.max.map((v) => Math.ceil(v - EPS) - 1);
	if (x0 < 0 || y0 < 0 || z0 < 0 || x1 >= SIZE[0] || z1 >= SIZE[2]) return true;
	for (let y = y0; y <= y1; y++)
		for (let z = z0; z <= z1; z++)
			for (let x = x0; x <= x1; x++) if (isSolid(blockAt(world, x, y, z))) return true;
	for (const obj of world.objects.values()) {
		if (obj.at[0] > x1 || obj.at[2] > z1 || obj.at[0] + WIDEST <= x0 || obj.at[2] + WIDEST <= z0)
			continue; // too far away to look closer
		if (!skip?.(obj) && solidBoxes(obj).some((b) => overlap(box, b))) return true;
	}
	return false;
}

/** An object fits when its whole box is inside the grid and free of blocks and other objects. */
export function fits(world: World, obj: ObjectInstance): boolean {
	const box = objectBox(obj);
	return box.max[1] <= SIZE[1] && !blocked(world, box, (o) => o.id === obj.id);
}

// The avatar: a 0.6 × 1.8 × 0.6 box, with `pos` at the middle of its feet.
const AVATAR: Shape = { half: 0.3 };
const HEIGHT = 1.8;
const GRAVITY = 32; // blocks/s²
const JUMP = 10; // blocks/s: about 1.3 blocks high, so one block up and never two
const MAX_FALL = 20;

export interface Body {
	pos: V;
	vy: number;
	onGround: boolean;
}

/** How wide a body is, from its middle to its side, and what it goes through. */
interface Shape {
	half: number;
	skip?: Skip;
}

const hit = (world: World, [x, y, z]: V, { half, skip }: Shape) =>
	blocked(world, { min: [x - half, y, z - half], max: [x + half, y + HEIGHT, z + half] }, skip);

/** One tick for the avatar, or a car (drive/): go at (vx, vz) blocks a second, step up one block (if it `climbs`), jump, fall. */
export function moveBody(
	world: World,
	b: Body,
	vx: number,
	vz: number,
	jump: boolean,
	dt: number,
	climbs = true,
	shape = AVATAR
) {
	if (hit(world, b.pos, shape)) {
		// Something was put where the avatar stands: climb out of it, a block a tick.
		b.pos = [b.pos[0], Math.floor(b.pos[1]) + 1, b.pos[2]];
		b.vy = 0;
		return;
	}
	if (jump && b.onGround) b.vy = JUMP;
	b.vy = Math.max(b.vy - GRAVITY * dt, -MAX_FALL);
	slide(world, b, 0, vx * dt, climbs, shape);
	slide(world, b, 2, vz * dt, climbs, shape);

	const p: V = [b.pos[0], b.pos[1] + b.vy * dt, b.pos[2]];
	const falling = b.vy < 0;
	b.onGround = false;
	if (!hit(world, p, shape)) {
		b.pos = p;
		return;
	}
	// Land on top of the block below, or stop under the one above.
	p[1] = falling ? Math.floor(p[1]) + 1 : Math.floor(p[1] + HEIGHT) - HEIGHT;
	if (!hit(world, p, shape)) b.pos = p;
	b.onGround = falling;
	b.vy = 0;
}

function slide(world: World, b: Body, axis: 0 | 2, d: number, climbs: boolean, shape: Shape) {
	const { half } = shape;
	if (!d) return;
	const p: V = [...b.pos];
	p[axis] += d;
	const up: V = [p[0], p[1] + 1, p[2]];
	if (!hit(world, p, shape)) b.pos = p;
	else if (climbs && b.onGround && !hit(world, up, shape))
		b.pos = up; // step up one block
	else {
		// Stop flush against what was walked into.
		p[axis] = d > 0 ? Math.floor(p[axis] + half) - half : Math.floor(p[axis] - half) + 1 + half;
		if (!hit(world, p, shape)) b.pos = p;
	}
}
