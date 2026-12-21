import type { Job, Vec3 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import type { Box } from '../collide.ts';
import type { Robot, World } from '../world.ts';
import type { Args } from './capabilities.ts';
import { waiting } from './buildJob.ts';
import { say } from './orders.ts';
import { arrive } from './walk.ts';

// The smaller jobs. Each runs a tick at a time and returns true when it is done.

const WORK = 10; // ticks a robot spends on a small piece of work: half a second
const FLOWERS = [0, 9, 2, 8, 10]; // red, pink, yellow, purple, white

export function runMove(world: World, robot: Robot, job: Job): boolean {
	const { to } = job.args as Args<'move'>;
	if (!arrive(world, robot, to)) return false;
	if (job.cap === 'explore') {
		say(world, robot, 'hereItIs');
		robot.pause = WORK * 2;
	}
	return true;
}

export function runTalk(world: World, robot: Robot, job: Job): boolean {
	world.events.push({ t: 'robotSays', robot: robot.id, line: (job.args as Args<'talk'>).line });
	return true;
}

/** Piilu picks up a pile of blocks where it stands and carries it to the build. */
export function runTransport(world: World, robot: Robot, job: Job): boolean {
	if (job.step === 0) {
		job.step = 1; // the pile is on its head from now on
		say(world, robot, 'carrying');
	}
	if (!arrive(world, robot, (job.args as Args<'transport'>).to)) return false;
	say(world, robot, 'delivered');
	robot.pause = WORK;
	return true;
}

/** The cells one step out from a box, going round it, every third one. */
function ringAround({ min, max }: Box): Vec3[] {
	const [x0, x1, z0, z1, y] = [min[0] - 1, max[0], min[2] - 1, max[2], min[1]];
	const cells: Vec3[] = [];
	for (let x = x0; x < x1; x++) cells.push([x, y, z0]);
	for (let z = z0; z < z1; z++) cells.push([x1, y, z]);
	for (let x = x1; x > x0; x--) cells.push([x, y, z1]);
	for (let z = z1; z > z0; z--) cells.push([x0, y, z]);
	return cells.filter((_, i) => i % 3 === 0);
}

/** Tilk plants a flower at a spot, or one by one in a ring round a build. */
export function runPlant(world: World, robot: Robot, job: Job): boolean {
	const args = job.args as Args<'plant'>;
	const spots = 'at' in args ? [args.at] : ringAround(args.around);
	const at = spots[job.step];
	if (!arrive(world, robot, at)) return false;
	robot.activity = 'idle';
	if (waiting(world, job)) return false; // at the first spot, until Kopp is done
	if (job.step === 0) say(world, robot, 'planting');
	const colors = [FLOWERS[job.step % FLOWERS.length]];
	const { buildId } = job;
	apply(
		world,
		{ t: 'placeObject', def: 'flower', at, rot: 0, size: 'M', colors, buildId },
		buildId
	);
	robot.activity = 'working';
	robot.aim = at;
	robot.pause = WORK;
	if (++job.step < spots.length) return false;
	say(world, robot, 'done1');
	return true;
}
