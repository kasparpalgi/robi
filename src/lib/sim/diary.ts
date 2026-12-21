import type { Vec3 } from '#lib/shared/save.ts';
import type { Box } from './collide.ts';
import { objectBox } from './collide.ts';
import { COLORS, MATERIALS, blockAt, type GameEvent, type World } from './world.ts';

// What was built today, for the pictures at the end of a session: each build a robot finished
// (its `built` event), and the child's own blocks, in heaps. Only what is still there.

const MAX = 6; // pictures
const GAP = 3; // blocks: closer than this, two of the child's blocks are one heap

const isBuilding = (b: number) => b >= 1 && b <= COLORS * MATERIALS.length;
const overlaps = (a: Box, b: Box) =>
	[0, 1, 2].every((i) => a.min[i] < b.max[i] && b.min[i] < a.max[i]);

function stillThere(world: World, box: Box): boolean {
	for (let x = box.min[0]; x < box.max[0]; x++)
		for (let y = box.min[1]; y < box.max[1]; y++)
			for (let z = box.min[2]; z < box.max[2]; z++)
				if (isBuilding(blockAt(world, x, y, z))) return true;
	return [...world.objects.values()].some((o) => overlaps(objectBox(o), box));
}

/** Cells in heaps: a cell joins the first heap it is close to. */
export function heaps(cells: Vec3[]): Box[] {
	const out: Box[] = [];
	for (const [x, y, z] of cells) {
		const near = out.find((b) =>
			[x, y, z].every((v, i) => v >= b.min[i] - GAP && v < b.max[i] + GAP)
		);
		if (!near) out.push({ min: [x, y, z], max: [x + 1, y + 1, z + 1] });
		else
			[x, y, z].forEach((v, i) => {
				near.min[i] = Math.min(near.min[i], v);
				near.max[i] = Math.max(near.max[i], v + 1);
			});
	}
	return out;
}

export function createDiary() {
	const builds: Box[] = [];
	const cells: Vec3[] = [];
	return {
		/** A frame's events: the builds that were finished. */
		saw(events: GameEvent[]) {
			for (const e of events)
				if (e.t === 'built') builds.push({ min: [...e.min], max: [...e.max] });
		},
		/** A block the child put down. */
		placed(cell: Vec3) {
			cells.push(cell);
		},
		/** The boxes to take a picture of, the newest last. */
		today(world: World): Box[] {
			const mine = heaps(cells.filter((c) => isBuilding(blockAt(world, ...c))));
			return [...builds.filter((b) => stillThere(world, b)), ...mine].slice(-MAX);
		}
	};
}
