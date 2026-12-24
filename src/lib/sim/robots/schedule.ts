import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { expand } from '../blueprints/index.ts';
import { EMPTY, RIPE, SOWN, bedsAt } from '../farm.ts';
import { PLACES, placesOf } from '../places.ts';
import { createRng, type Rng } from '../rng.ts';
import { flatSpot } from '../spots.ts';
import {
	GRASS,
	SIZE,
	WATER,
	blockAt,
	hourOf,
	index,
	isNight,
	onceToday,
	type Robot,
	type World
} from '../world.ts';
import { assign } from './orders.ts';
import { chat } from './speak.ts';
import type { Task } from './validate.ts';
import { ROBOT_IDS, groundAt, padOf } from './walk.ts';
import { hypot } from '../hypot.ts';

// What a robot does when nobody has asked it for anything (doc/plan/04-ai-agents.md › Schedule):
// by the game hour, from fixed rules and seeded chance. When there is nothing to do, it takes a walk.

type Doing = (world: World, rng: Rng) => Task[];
const move = (to: Vec3): Task => ({ cap: 'move', args: { to } });
const talk = (line: string): Task => ({ cap: 'talk', args: { line } });

/** A short walk somewhere round home, on dry land. */
const stroll: Doing = (world, rng) => {
	const [hx, , hz] = padOf(world, 'tilk');
	for (let i = 0; i < 8; i++) {
		const [x, z] = [hx + rng.int(-9, 9), hz + rng.int(-9, 9)];
		const y = groundAt(world, x, z);
		if (x > 0 && z > 0 && x < SIZE[0] && z < SIZE[2] && blockAt(world, x, y, z) !== WATER)
			return [move([x, y, z])];
	}
	return [];
};

/** Kopp looks over something that was built: it goes to one of its blocks. */
const inspect: Doing = (world, rng) => {
	const built: number[] = [];
	world.blocks.forEach((b, i) => b && b < GRASS && built.push(i));
	if (!built.length || rng.chance(0.5)) return []; // it takes a walk in between
	const i = rng.pick(built);
	const [x, z] = [i % SIZE[0], Math.floor(i / SIZE[0]) % SIZE[2]];
	return [move([x, Math.floor(i / index(0, 1, 0)), z]), talk('kopp.inspect')];
};

const PROJECTS = [
	{ blueprint: 'path', params: { length: 5, width: 1 } },
	{ blueprint: 'path', params: { length: 4, width: 2, dir: 'z' } },
	{ blueprint: 'tower', params: { w: 3, height: 4 } }
];
const MAX_OWN = 4; // of the builds Kopp remembers, so the island stays the child's

/** Kopp's own small project: one a day, on free ground near home. */
const project: Doing = (world, rng) => {
	const own = world.ai.memory.kopp.filter((f) => f.kind === 'built' && !f.with);
	if (own.length >= MAX_OWN || !onceToday(world, 'project')) return [];
	const { blueprint, params } = rng.pick(PROJECTS);
	const plan = expand(blueprint, { ...params, color: rng.int(0, 9) }, [0, 0, 0]);
	if (typeof plan === 'string') return [];
	const [w, , d] = plan.box.max;
	const [x, y, z] = padOf(world, 'kopp');
	const at = flatSpot(world, w + 2, d + 2, [x + rng.int(-6, 6), y, z + rng.int(4, 9)]);
	if (!at) return [];
	const spot = [at[0] + 1, at[1], at[2] + 1]; // room for Tilk's flowers all round
	return [
		{ cap: 'build', args: { blueprint, params: { ...params, color: rng.int(0, 9) }, at: spot } }
	];
};

const beds =
	(stage: number, task: (bed: string) => Task): Doing =>
	(world) =>
		bedsAt(world, stage)
			.slice(0, 1)
			.map((b) => task(b.id));
const sow = beds(EMPTY, (bed) => ({ cap: 'plant', args: { what: 'carrot', bed } }));
const water = beds(SOWN, (bed) => ({ cap: 'water', args: { bed } }));
const harvest = beds(RIPE, (bed) => ({ cap: 'harvest', args: { bed } }));

/** Tilk looks in on the chickens. */
const feed: Doing = (world, rng) => {
	const coops = [...world.objects.values()].filter((o) => o.defId === 'coop');
	return coops.length ? [move(rng.pick(coops).at), talk('tilk.hen')] : [];
};

const patrol: Doing = (world, rng) => {
	const place = rng.pick(PLACES.filter((p) => p !== 'home'));
	return [{ cap: 'explore', args: { to: placesOf(world)[place], place } }];
};

/** Piilu finds a treasure and fetches the child: once a day, while there is one left. */
const discover: Doing = (world, rng) => {
	const next = world.treasures.find((t) => !t.found);
	if (!next || world.calm || !onceToday(world, 'treasure')) return patrol(world, rng);
	return [{ cap: 'explore', args: { treasure: next.id } }];
};

/** From this hour on, until the next line. */
export const DAY: Record<RobotId, [from: number, doing: Doing][]> = {
	kopp: [
		[6, inspect],
		[13, project], // when Piilu is back to bring the blocks
		[16, inspect]
	],
	tilk: [
		[6, water],
		[9, harvest],
		[12, sow],
		[14, water],
		[17, feed]
	],
	piilu: [
		[6, patrol],
		[9, discover],
		[13, patrol]
	]
};

/** Gives a robot with an empty queue its next activity, and a short rest before it starts. */
export function live(world: World, robot: Robot) {
	const rng = createRng(world.seed ^ (world.time * 3 + ROBOT_IDS.indexOf(robot.id))); // the same world, the same day
	if (isNight(world)) {
		const pad = padOf(world, robot.id);
		if (hypot(pad[0] + 0.5 - robot.pos[0], pad[2] + 0.5 - robot.pos[2]) < 1) {
			robot.activity = 'charging';
			return;
		}
		chat(world, robot, 'charging');
		assign(world, robot.id, move(pad), 'schedule');
		robot.pause = 20; // and if the way is blocked, it does not try again every tick
		return;
	}
	const [, doing] = DAY[robot.id].findLast(([from]) => hourOf(world) >= from)!;
	const own = doing(world, rng);
	for (const task of own.length ? own : stroll(world, rng))
		assign(world, robot.id, task, 'schedule');
	robot.pause = rng.int(40, 120);
}
