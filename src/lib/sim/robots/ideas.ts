import type { et } from '#lib/i18n/et.ts';
import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { objectBox } from '../collide.ts';
import { SOWN, bedsAt } from '../farm.ts';
import { layout } from '../island.ts';
import { placesOf } from '../places.ts';
import { locked } from '../treasure.ts';
import { AIR, GRASS, SIZE, WATER, blockAt, isSolid, type World } from '../world.ts';

// What the island could use now, for the picture cards behind 💡 (doc/plan/04-ai-agents.md › Ideas).
// Each rule reads the world and says where, or null when it does not apply.

/** What a card does: a robot's job on a thing, or an object for the child to place. */
export type IdeaTask =
	| { robot: 'kopp'; job: 'build'; thing: string; params?: Record<string, unknown> }
	| { robot: 'tilk'; job: 'water' | 'plant'; thing: string }
	| { robot: 'piilu'; job: 'explore'; thing: string }
	| { place: string };
export interface Idea {
	id: keyof typeof et.ideas; // also its line: `ideas.<id>`
	task: IdeaTask;
	near: Vec3; // what it is about
}

const build = (thing: string) => ({ robot: 'kopp', job: 'build', thing }) as const;
const place = (def: string): IdeaTask => ({ place: def });
const isBuilt = (b: number) => b > AIR && b < GRASS;

/** Things the rules ask about, worked out once. */
function look(world: World) {
	const all = (def: string) => [...world.objects.values()].filter((o) => o.defId === def);
	const spots = placesOf(world);
	let [blocks, tallest, overWater, paved] = [0, 0, 0, 0];
	let top: Vec3 | null = null;
	for (let z = 0; z < SIZE[2]; z++)
		for (let x = 0; x < SIZE[0]; x++) {
			let [column, wet, last] = [0, false, -1];
			for (let y = 0; y < SIZE[1]; y++) {
				const b = blockAt(world, x, y, z);
				if (b === WATER) wet = true;
				if (isBuilt(b)) [column, last] = [column + 1, y];
			}
			blocks += column;
			if (column && wet) overWater++;
			if (column === 1 && !wet) paved++;
			if (column > tallest) [tallest, top] = [column, [x, last, z]];
		}
	return { all, spots, blocks, tallest, top, overWater, paved };
}
type Seen = ReturnType<typeof look>;

/** Is there a solid block somewhere above this object? */
function covered(world: World, o: ObjectInstance): boolean {
	const { max } = objectBox(o);
	for (let y = max[1]; y < SIZE[1]; y++)
		if (isSolid(blockAt(world, o.at[0], y, o.at[2]))) return true;
	return false;
}

/** Is there a fence or a wall on at least three sides? (The fourth may have the gate.) */
export function fenced(world: World, o: ObjectInstance): boolean {
	const { min, max } = objectBox(o);
	const fences = new Set<string>();
	for (const f of world.objects.values()) {
		if (f.defId !== 'fence') continue;
		const box = objectBox(f);
		for (let x = box.min[0]; x < box.max[0]; x++)
			for (let z = box.min[2]; z < box.max[2]; z++) fences.add(`${x},${z}`);
	}
	const wall = (x: number, z: number) =>
		fences.has(`${x},${z}`) || isBuilt(blockAt(world, x, min[1], z));
	const [cx, cz] = [Math.floor((min[0] + max[0]) / 2), Math.floor((min[2] + max[2]) / 2)];
	const sides = [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1]
	].filter(([dx, dz]) => {
		for (let i = 1; i <= 10; i++) if (wall(cx + dx * i, cz + dz * i)) return true;
		return false;
	});
	return sides.length >= 3;
}

type Rule = [id: Idea['id'], task: IdeaTask, where: (w: World, s: Seen) => Vec3 | null | undefined];

// The most useful first.
const RULES: Rule[] = [
	['fenceForChickens', build('fenceRing'), (w, s) => s.all('coop').find((o) => !fenced(w, o))?.at],
	['waterCarrots', { robot: 'tilk', job: 'water', thing: 'carrot' }, (w) => bedsAt(w, SOWN)[0]?.at],
	[
		'bridgeOverLake',
		{ ...build('bridge'), params: { length: 17 } }, // from shore to shore
		(w, s) => {
			const { x, z } = layout(w.seed).lake;
			return s.overWater < 3 ? [x, s.spots.lake[1], z] : null;
		}
	],
	['houseForBed', build('house'), (w, s) => s.all('bed').find((o) => !covered(w, o))?.at],
	[
		'doorForHouse',
		place('door'),
		(_, s) => (s.blocks >= 40 && !s.all('door').length ? s.top : null)
	],
	[
		'roofForHouse',
		build('house'),
		(w, s) => {
			// A door with open sky on both sides of it leads into a house without a roof.
			const open = (o: ObjectInstance, d: number) =>
				!covered(w, {
					...o,
					at: [o.at[0] + (o.rot % 2 ? d : 0), o.at[1], o.at[2] + (o.rot % 2 ? 0 : d)]
				});
			return s.blocks >= 20 ? s.all('door').find((o) => open(o, 2) && open(o, -2))?.at : null;
		}
	],
	[
		'windowForHouse',
		place('window'),
		(_, s) => (s.all('window').length ? null : s.all('door')[0]?.at)
	],
	['plantCarrots', place('carrots'), (_, s) => (s.all('carrots').length ? null : s.spots.home)],
	['lampForNight', place('lamp'), (_, s) => (s.all('lamp').length ? null : s.all('door')[0]?.at)],
	['garageForCar', build('house'), (w, s) => s.all('car').find((o) => !covered(w, o))?.at],
	['roadForCar', build('path'), (_, s) => (s.paved < 8 ? s.all('car')[0]?.at : null)],
	[
		'launchPad',
		build('path'),
		(w, s) => s.all('rocket').find((o) => !isBuilt(blockAt(w, o.at[0], o.at[1] - 1, o.at[2])))?.at
	],
	[
		'flagOnTower',
		place('flag'),
		(_, s) => (s.tallest >= 8 && !s.all('flag').length ? s.top : null)
	],
	['coopForFarm', place('coop'), (_, s) => (s.all('coop').length ? null : s.spots.home)],
	[
		'flowersByHouse',
		{ robot: 'tilk', job: 'plant', thing: 'flower' },
		(_, s) => (s.all('flower').length ? null : s.all('door')[0]?.at)
	],
	[
		'exploreCave',
		{ robot: 'piilu', job: 'explore', thing: 'cave' },
		(w, s) => (locked(w, 'rocket') ? s.spots.cave : null)
	],
	['boatOnLake', place('boat'), (_, s) => (s.all('boat').length ? null : s.spots.lake)],
	['slideFromHill', place('slide'), (_, s) => (s.all('slide').length ? null : s.spots.hill)],
	['sandboxOnBeach', place('sandbox'), (_, s) => (s.all('sandbox').length ? null : s.spots.beach)],
	['swingInForest', place('swing'), (_, s) => (s.all('swing').length ? null : s.spots.forest)],
	['tallTower', build('tower'), (_, s) => (s.tallest < 8 ? s.spots.home : null)],
	['treehouse', build('treehouse'), (_, s) => s.spots.forest] // always a good idea
];

/** Everything the island could use now, the most useful first. */
export function ideas(world: World): Idea[] {
	const seen = look(world);
	return RULES.flatMap(([id, task, where]) => {
		const near = where(world, seen);
		return near ? [{ id, task, near }] : [];
	});
}
