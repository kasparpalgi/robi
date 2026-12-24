import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { isNight, type World } from '../world.ts';
import { assign } from './orders.ts';
import { hypot } from '../hypot.ts';

// Something new has appeared: a robot nearby walks over and says a fitting line. At most once a
// minute, and never in calm mode, so the child is not interrupted all the time.

const EARSHOT = 12; // blocks
const GAP = 60 * 20; // ticks

/** What fits each object or build. The robot that says it is in the name. */
const LINES: Record<string, string> = {
	tree: 'tilk.seeTree',
	flower: 'tilk.seeFlower',
	mushroom: 'tilk.seeMushroom',
	carrots: 'tilk.seeCarrots',
	coop: 'tilk.seeCoop',
	well: 'tilk.seeWell',
	hay: 'tilk.seeHay',
	pool: 'tilk.seePool',
	fence: 'tilk.seeFence',
	fenceRing: 'tilk.seeFence',
	door: 'kopp.seeDoor',
	stairs: 'kopp.seeStairs',
	lamp: 'kopp.seeLamp',
	rocket: 'kopp.seeRocket',
	boat: 'piilu.seeBoat',
	car: 'piilu.seeCar',
	balloon: 'piilu.seeBalloon',
	train: 'piilu.seeTrain',
	slide: 'piilu.seeSlide',
	slideTower: 'piilu.seeSlide',
	flag: 'piilu.seeFlag'
};
const ANY: Record<RobotId, string> = {
	kopp: 'kopp.seeNew',
	tilk: 'tilk.seeNew',
	piilu: 'piilu.seeSomething'
};

/** `what` (an object or a blueprint) now stands at `at`. Its builder does not react to its own work. */
export function react(world: World, what: string, at: Vec3, builder?: RobotId) {
	if (!world.living || world.calm || isNight(world) || world.time - world.reactAt < GAP) return;
	const line = LINES[what];
	const far = (r: World['robots'][0]) => hypot(r.pos[0] - at[0], r.pos[2] - at[2]);
	const [robot] = world.robots
		.filter((r) => r.id !== builder && far(r) <= EARSHOT)
		.filter((r) => r.queue.every((j) => j.source === 'schedule'))
		// The one with a line for it first, then the nearest.
		.sort(
			(a, b) => Number(!line?.startsWith(a.id)) - Number(!line?.startsWith(b.id)) || far(a) - far(b)
		);
	if (!robot) return;
	world.reactAt = world.time;
	assign(world, robot.id, { cap: 'move', args: { to: at } }, 'reaction');
	const say = line?.startsWith(robot.id) ? line : ANY[robot.id];
	assign(world, robot.id, { cap: 'talk', args: { line: say } }, 'reaction');
}
