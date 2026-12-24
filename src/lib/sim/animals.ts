import type { Vec3 } from '#lib/shared/save.ts';
import { blocked, toWorld } from './collide.ts';
import { cellOf } from './path.ts';
import { placesOf } from './places.ts';
import { createRng } from './rng.ts';
import { AIR, GRASS, blockAt, isNight, type Animal, type World } from './world.ts';
import { hypot } from './hypot.ts';

// Two chickens for every coop and a frog by the lake. They step about near home, a cell at a time,
// and sleep at night. They do not talk. A fence keeps chickens in.

const STEP = { hen: 1.5 / 20, frog: 3 / 20 }; // blocks a tick
const RANGE = 5; // blocks from home
const HENS = 2;

export function tickAnimals(world: World) {
	if (world.time % 20 === 0 || !world.animals.length) gather(world);
	for (const a of world.animals) move(world, a);
}

/** Chickens come with their coop and go with it. The frog is always there. */
function gather(world: World) {
	const homes = new Map<string, [Animal['kind'], Vec3]>([['frog', ['frog', placesOf(world).lake]]]);
	for (const o of world.objects.values()) {
		if (o.defId !== 'coop') continue;
		const door = cellOf(toWorld(o, [0.5, 0, 1.5])); // the open side of the coop
		for (let i = 0; i < HENS; i++) homes.set(`${o.id}-${i}`, ['hen', door]);
	}
	world.animals = world.animals.filter((a) => homes.get(a.id)?.[1].join() === a.home.join());
	for (const [id, [kind, home]] of homes) {
		if (world.animals.some((a) => a.id === id)) continue;
		const pos: Animal['pos'] = [home[0] + 0.5, home[1], home[2] + 0.5];
		world.animals.push({ id, kind, home, pos, to: null, rest: 0 });
	}
}

function move(world: World, a: Animal) {
	if (a.rest > 0) {
		a.rest--;
		return;
	}
	if (!a.to) {
		if (!isNight(world)) choose(world, a);
		return;
	}
	const target = [a.to[0] + 0.5, a.to[1], a.to[2] + 0.5];
	const d = hypot(...target.map((v, i) => v - a.pos[i]));
	const k = Math.min(1, STEP[a.kind] / (d || 1));
	a.pos = a.pos.map((v, i) => v + (target[i] - v) * k) as Animal['pos'];
	if (k === 1) a.to = null;
}

/** The next cell: beside this one, on open ground, not far from home. Now and then a rest instead. */
function choose(world: World, a: Animal) {
	const rng = createRng(world.seed ^ (world.time * 31 + world.animals.indexOf(a)));
	if (rng.chance(0.4)) {
		a.rest = rng.int(20, 80);
		return;
	}
	const [x, y, z] = cellOf(a.pos);
	const [dx, dz] = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]] as const); // prettier-ignore
	const [nx, nz] = [x + dx, z + dz];
	const back = hypot(nx - a.home[0], nz - a.home[2]) > RANGE;
	const to = [y, y - 1, y + 1].find((ny) => stands(world, nx, ny, nz));
	if (to === undefined || back) a.rest = 5;
	else a.to = [nx, to, nz];
}

/** Dry ground of the island's own: an animal does not climb what was built, so a low wall is a fence. */
const stands = (world: World, x: number, y: number, z: number) =>
	blockAt(world, x, y, z) === AIR &&
	blockAt(world, x, y - 1, z) >= GRASS &&
	!blocked(world, { min: [x + 0.2, y, z + 0.2], max: [x + 0.8, y + 0.6, z + 0.8] });
