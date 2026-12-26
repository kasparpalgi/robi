import type { Vec3 } from '#lib/shared/save.ts';
import { blocked, solidBoxes, type Box } from './collide.ts';
import { hypot } from './hypot.ts';
import { SIZE, blockAt, isSolid, type World } from './world.ts';

// Path-finding on the block grid: A* over the cells the avatar can stand in. A cell is named by
// the block its feet are in. The path steps one block up or down at most.

const MAX_EXPANDED = 20000; // a safety stop; the whole island is about 6,000 cells
const SIDE: [number, number][] = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1]
];
const DIAGONAL: [number, number][] = [
	[1, 1],
	[1, -1],
	[-1, 1],
	[-1, -1]
];

const key = (x: number, y: number, z: number) => x + SIZE[0] * (z + SIZE[2] * y);

/** The cell the avatar's feet are in. */
export const cellOf = (pos: readonly number[]): Vec3 => [
	Math.floor(pos[0]),
	Math.floor(pos[1] + 1e-6),
	Math.floor(pos[2])
];

/** Where a body in the air comes down: a path has to start on the ground. */
export function landing(world: World, [x, y, z]: Vec3): Vec3 {
	const under = (h: number) =>
		blocked(world, { min: [x + 0.2, h - 0.1, z + 0.2], max: [x + 0.8, h, z + 0.8] });
	while (y > 1 && !under(y)) y--;
	return [x, y, z];
}

type Search = Parameters<typeof search>;

/**
 * A path from `from` to `to` (the cells to walk through, not including the start). When `to`
 * cannot be reached, the path ends at the closest cell that can. Empty if there is nowhere to go.
 * It stays `within` a box, if there is one, and goes through the objects that `skip` names (the car it is for).
 * With `falls` it also goes over edges, however deep it is there. It never stands in a cell that is `shut` (water, for a car).
 */
export const findPath = (...asked: Search): Vec3[] => search(...asked).path;

/** The path, whether it gets there, and in how many cells it has looked: when it does not get there, all that can be reached. */
export function search(
	world: World,
	from: Vec3,
	to: Vec3,
	within?: Box,
	skip?: Parameters<typeof blocked>[2],
	falls = false,
	shut?: (x: number, y: number, z: number) => boolean
) {
	const free = new Map<number, boolean>();
	// The cells with something of an object in them. Everywhere else only the blocks count, which is much quicker.
	const taken = new Set<number>();
	for (const obj of world.objects.values())
		for (const { min, max } of skip?.(obj) ? [] : solidBoxes(obj))
			for (let y = Math.floor(min[1]); y < max[1]; y++)
				for (let z = Math.floor(min[2]); z < max[2]; z++)
					for (let x = Math.floor(min[0]); x < max[0]; x++) taken.add(key(x, y, z));
	const outside = (...cell: Vec3) =>
		within !== undefined && cell.some((v, i) => v < within.min[i] || v >= within.max[i]);
	const isFree = (x: number, y: number, z: number) => {
		const k = key(x, y, z);
		let f = free.get(k);
		if (f === undefined) {
			f =
				x >= 0 &&
				z >= 0 &&
				x < SIZE[0] &&
				z < SIZE[2] &&
				y >= 1 &&
				y < SIZE[1] - 2 &&
				!outside(x, y, z) &&
				!isSolid(blockAt(world, x, y, z)) &&
				!isSolid(blockAt(world, x, y + 1, z)) &&
				!(
					(taken.has(key(x, y, z)) || taken.has(key(x, y + 1, z))) &&
					blocked(world, { min: [x + 0.2, y, z + 0.2], max: [x + 0.8, y + 1.8, z + 0.8] }, skip)
				);
			free.set(k, f);
		}
		return f;
	};
	// Standing on a block, or on top of an object that can be stood on (stairs, a trampoline).
	const stands = (x: number, y: number, z: number) =>
		isFree(x, y, z) &&
		(isSolid(blockAt(world, x, y - 1, z)) ||
			(taken.has(key(x, y - 1, z)) &&
				blocked(world, { min: [x + 0.2, y - 0.1, z + 0.2], max: [x + 0.8, y, z + 0.8] }, skip))) &&
		!shut?.(x, y, z);

	// Distance to the goal that never overestimates: flat steps cost 1, diagonals 1.4, a step up or down 1 more.
	const dist = (x: number, y: number, z: number) => {
		const dx = Math.abs(x - to[0]);
		const dz = Math.abs(z - to[2]);
		return Math.max(dx, dz) + 0.4 * Math.min(dx, dz) + Math.abs(y - to[1]);
	};

	type Node = { x: number; y: number; z: number; g: number; f: number; from: Node | null };
	const open = new Heap();
	const best = new Map<number, Node>();
	const done = new Set<number>();
	const start: Node = { x: from[0], y: from[1], z: from[2], g: 0, f: 0, from: null };
	open.push(start);
	best.set(key(...from), start);
	let closest = start;
	let goal: Node | null = null;

	for (let n = 0; n < MAX_EXPANDED && !goal; n++) {
		const cur = open.pop() as Node | undefined;
		if (!cur) break;
		const k = key(cur.x, cur.y, cur.z);
		if (done.has(k)) continue;
		done.add(k);
		if (cur.x === to[0] && cur.y === to[1] && cur.z === to[2]) goal = cur;
		const left = dist(cur.x, cur.y, cur.z);
		const near = dist(closest.x, closest.y, closest.z);
		if (left < near || (left === near && cur.g < closest.g)) closest = cur;

		const go = (x: number, y: number, z: number, cost: number) => {
			const nk = key(x, y, z);
			const g = cur.g + cost;
			if (done.has(nk) || (best.get(nk)?.g ?? Infinity) <= g) return;
			const node: Node = { x, y, z, g, f: g + dist(x, y, z), from: cur };
			best.set(nk, node);
			open.push(node);
		};
		for (const [dx, dz] of SIDE) {
			const [x, z] = [cur.x + dx, cur.z + dz];
			if (stands(x, cur.y, z)) go(x, cur.y, z, 1);
			else if (stands(x, cur.y + 1, z) && isFree(cur.x, cur.y + 1, cur.z))
				go(x, cur.y + 1, z, 2); // with room over the head
			else if (isFree(x, cur.y, z) && stands(x, cur.y - 1, z)) go(x, cur.y - 1, z, 2);
			else if (falls && isFree(x, cur.y, z)) {
				const [, y] = landing(world, [x, cur.y, z]);
				if (stands(x, y, z)) go(x, y, z, 1 + cur.y - y);
			}
		}
		for (const [dx, dz] of DIAGONAL) {
			// Only across flat ground with both sides open, so the body never clips a corner.
			const [x, z] = [cur.x + dx, cur.z + dz];
			if (stands(x, cur.y, z) && stands(cur.x + dx, cur.y, cur.z) && stands(cur.x, cur.y, z))
				go(x, cur.y, z, 1.4);
		}
	}

	const path: Vec3[] = [];
	for (let node = goal ?? closest; node.from; node = node.from) path.push([node.x, node.y, node.z]);
	return { path: path.reverse(), there: goal !== null, room: done.size };
}

/** The velocity for one tick (of so many `seconds`) along the path of a body: a step of its way, round any corners it reaches. */
export function alongPath(
	{ pos, path }: { pos: readonly number[]; path: Vec3[] },
	speed: number,
	seconds: number
): [number, number] {
	let left = speed * seconds;
	let [cx, cz] = [pos[0], pos[2]];
	let [dx, dz] = [0, 0];
	while (left > 1e-9 && path.length) {
		const ex = path[0][0] + 0.5 - cx;
		const ez = path[0][2] + 0.5 - cz;
		const d = hypot(ex, ez);
		const k = d <= left + 1e-9 ? 1 : left / d;
		[dx, dz, cx, cz] = [dx + ex * k, dz + ez * k, cx + ex * k, cz + ez * k];
		left -= d * k;
		if (k === 1) path.shift();
	}
	return [dx / seconds, dz / seconds];
}

/** A min-heap of nodes by `f`. */
class Heap {
	private items: { f: number }[] = [];
	push(item: { f: number }) {
		const a = this.items;
		let i = a.push(item) - 1;
		while (i > 0 && a[(i - 1) >> 1].f > a[i].f) {
			[a[(i - 1) >> 1], a[i]] = [a[i], a[(i - 1) >> 1]];
			i = (i - 1) >> 1;
		}
	}
	pop() {
		const a = this.items;
		const top = a[0];
		const last = a.pop();
		if (a.length && last) {
			a[0] = last;
			for (let i = 0; ;) {
				let m = i;
				for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c].f < a[m].f) m = c;
				if (m === i) break;
				[a[m], a[i]] = [a[i], a[m]];
				i = m;
			}
		}
		return top;
	}
}
