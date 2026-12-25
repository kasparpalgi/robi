import type { FriendKind, Vec3 } from '#lib/shared/save.ts';
import { blocked, toWorld } from './collide.ts';
import { cellOf } from './path.ts';
import { placesOf } from './places.ts';
import { createRng } from './rng.ts';
import { flatSpot } from './spots.ts';
import type { Critter } from './quest/critters.ts';
import { AIR, GRASS, blockAt, isNight, type Animal, type World } from './world.ts';
import { hypot } from './hypot.ts';

// Two chickens for every coop, a frog by the lake, and the friends from the adventure (quest/) round the robots' home.
// They step about near home, a cell at a time, and sleep at night. They do not talk. A fence keeps chickens in.

const STEP: Partial<Record<Animal['kind'], number>> = { hen: 1.5 / 20, frog: 3 / 20 }; // blocks a tick
const PACE = 2 / 20; // the others
const RANGE = 5; // blocks from home
const HENS = 2;

/** Every animal that is on the island now: also those of the adventure (quest/), and on the second island only its own (voyage/). */
export const animalsHere = ({ animals, quest, voyage }: World): (Animal | Critter)[] =>
	voyage ? voyage.animals : [...animals, ...(quest?.animals ?? [])];

export const friendId = (kind: FriendKind) => `friend-${kind}`;

export function tickAnimals(world: World) {
	if (world.time % 20 === 0 || !world.animals.length) gather(world);
	for (const a of world.animals) move(world, a);
}

/** Chickens come with their coop and go with it. The frog is always there. A friend is, unless it is in an adventure. */
function gather(world: World) {
	const homes = new Map<string, [Animal['kind'], Vec3]>([['frog', ['frog', placesOf(world).lake]]]);
	for (const o of world.objects.values()) {
		if (o.defId !== 'coop') continue;
		const door = cellOf(toWorld(o, [0.5, 0, 1.5])); // the open side of the coop
		for (let i = 0; i < HENS; i++) homes.set(`${o.id}-${i}`, ['hen', door]);
	}
	const friends = world.album.friends.filter(
		(kind) => !world.quest?.animals.some((a) => a.kind === kind)
	);
	const isFriend = (id: string) => friends.some((kind) => friendId(kind) === id);
	world.animals = world.animals.filter(
		(a) => isFriend(a.id) || homes.get(a.id)?.[1].join() === a.home.join()
	);
	for (const [i, kind] of friends.entries()) {
		if (world.animals.some((a) => a.id === friendId(kind))) continue;
		const [x, y, z] = placesOf(world).home;
		const near: Vec3 = [x - 3 + 2 * (i % 4), y, z + 3 + 2 * (i >> 2)];
		homes.set(friendId(kind), [kind, flatSpot(world, 1, 1, near) ?? near]);
	}
	for (const [id, [kind, home]] of homes) {
		if (world.animals.some((a) => a.id === id)) continue;
		world.animals.push(animalAt(id, kind, home));
	}
}

export const animalAt = (id: string, kind: Animal['kind'], home: Vec3): Animal => ({
	id,
	kind,
	home,
	pos: [home[0] + 0.5, home[1], home[2] + 0.5],
	to: null,
	rest: 0
});

function move(world: World, a: Animal) {
	if (a.rest > 0) a.rest--;
	else if (a.to) glide(a, STEP[a.kind] ?? PACE);
	else if (!isNight(world)) choose(world, a);
}

/** `step` blocks towards the cell it is stepping to. */
export function glide(a: Animal, step: number) {
	if (!a.to) return;
	const target = [a.to[0] + 0.5, a.to[1], a.to[2] + 0.5];
	const d = hypot(...target.map((v, i) => v - a.pos[i]));
	const k = Math.min(1, step / (d || 1));
	a.pos = a.pos.map((v, i) => v + (target[i] - v) * k) as Animal['pos'];
	if (k === 1) a.to = null;
}

export const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const; // prettier-ignore

/** The cell beside an animal that way, on open ground and not far from home, or null. */
export function cellBeside(world: World, a: Animal, [dx, dz]: (typeof WAYS)[number]): Vec3 | null {
	const [x, y, z] = cellOf(a.pos);
	const [nx, nz] = [x + dx, z + dz];
	const far = (cx: number, cz: number) => hypot(cx - a.home[0], cz - a.home[2]);
	if (far(nx, nz) > RANGE && far(nx, nz) >= far(x, z)) return null; // from further away it only comes closer
	const ny = [y, y - 1, y + 1].find((h) => stands(world, nx, h, nz));
	return ny === undefined ? null : [nx, ny, nz];
}

/** The next cell, or now and then a rest instead. */
function choose(world: World, a: Animal) {
	const rng = createRng(world.seed ^ (world.time * 31 + world.animals.indexOf(a)));
	if (rng.chance(0.4)) {
		a.rest = rng.int(20, 80);
		return;
	}
	a.to = cellBeside(world, a, rng.pick(WAYS));
	if (!a.to) a.rest = 5;
}

/** Dry ground of the island's own: an animal does not climb what was built, so a low wall is a fence. */
const stands = (world: World, x: number, y: number, z: number) =>
	blockAt(world, x, y, z) === AIR &&
	blockAt(world, x, y - 1, z) >= GRASS &&
	!blocked(world, { min: [x + 0.2, y, z + 0.2], max: [x + 0.8, y + 0.6, z + 0.8] });
