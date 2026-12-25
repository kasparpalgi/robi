import type { Vec3 } from '#lib/shared/save.ts';
import { islandNow, putBack, stand, type Before } from './aside.ts';
import { defOf } from './catalog/index.ts';
import type { Command, Reason } from './commands.ts';
import { playerOf } from './players.ts';
import { endRace } from './race.ts';
import { endRide } from './ride.ts';
import { groundAt } from './robots/walk.ts';
import { flatSpot } from './spots.ts';
import { SIZE, setObject, type World } from './world.ts';

// "Loe ja leia" on the island of one page: the things to choose from, around the one who finds. The one who reads has
// none. Which one is right, only the server knows (server/find.ts).

export interface Find {
	by: string; // the player of this page
	before: Before; // the island without the things
}

const ID = 'find-';
/** Where the things go, from the finder: near enough to see, and not in a heap. */
const AROUND = [
	[0, -6],
	[6, -2],
	[-6, -2],
	[4, 5],
	[-5, 5]
];
const MARGIN = 3; // blocks from the edge of the world, as wide as the widest thing

/** The commands that work during a round, and only from the one who plays. The others would change the island. */
export const inFind = (find: Find, { t }: Command, by: string) =>
	t === 'bedtime' ||
	(by === find.by &&
		['walkTo', 'steer', 'startFind', 'findThings', 'findTap', 'leaveFind'].includes(t));

export function startFind(world: World, by: string): Reason | null {
	if (world.intro) return 'notYet';
	endRace(world);
	endFind(world);
	const p = playerOf(world, by);
	endRide(p);
	stand(p);
	world.find = { by, before: islandNow(world) };
	p.seat = null; // the car waits: `before` has it
	return null;
}

/** Other things in place of the last ones. */
export function putThings(world: World, defs: string[]): Reason | null {
	if (!world.find) return 'notFinding';
	if (defs.length > AROUND.length || !defs.every(defOf)) return 'unknownDef';
	for (const id of [...world.objects.keys()]) if (id.startsWith(ID)) setObject(world, id, null);
	const [px, , pz] = playerOf(world, world.find.by).pos;
	for (const [i, defId] of defs.entries()) {
		const [w, , d] = defOf(defId)!.footprint;
		const inside = (v: number, size: number) =>
			Math.min(size - 1 - MARGIN, Math.max(MARGIN, Math.floor(v)));
		const x = inside(px + AROUND[i][0], SIZE[0]);
		const z = inside(pz + AROUND[i][1], SIZE[2]);
		const near: Vec3 = [x, groundAt(world, x, z), z];
		const id = `${ID}${i}`;
		const at = flatSpot(world, w, d, near) ?? near; // on an island with no room at all, in something else
		setObject(world, id, { id, defId, at, rot: 0, size: 'M', colors: [] });
	}
	return null;
}

/** A thing that is tapped moves, as on the island, and does nothing else. */
export function tapThing(world: World, id: string): Reason | null {
	if (!world.find) return 'notFinding';
	if (!world.objects.has(id)) return 'unknownObject';
	world.events.push({ t: 'objectTapped', id });
	return null;
}

/** The round is over, or somebody leaves it: the island is as it was before. */
export function endFind(world: World) {
	if (!world.find) return;
	const { before } = world.find;
	world.find = null;
	putBack(world, before);
}
