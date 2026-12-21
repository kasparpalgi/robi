import type { Job, Vec3 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import type { Box } from '../collide.ts';
import type { Place } from '../places.ts';
import type { Robot, World } from '../world.ts';
import { runBed } from './bedJob.ts';
import type { Args } from './capabilities.ts';
import { runLead } from './lead.ts';
import { groupOf, waiting } from './buildJob.ts';
import { remember } from './memory.ts';
import { tell } from './speak.ts';
import { arrive } from './walk.ts';

// The smaller jobs. Each runs a tick at a time and returns true when it is done.

const WORK = 10; // ticks a robot spends on a small piece of work: half a second
const FLOWERS = [0, 9, 2, 8, 10]; // red, pink, yellow, purple, white

export const runMove = (world: World, robot: Robot, job: Job): boolean =>
	arrive(world, robot, (job.args as Args<'move'>).to);

// What Piilu says at each place.
const SEEN: Partial<Record<Place, string>> = {
	beach: 'shell',
	cave: 'echo',
	lake: 'fish',
	hill: 'hilltop'
};

/** Piilu goes to have a look at a place, or leads the child to a treasure. */
export function runExplore(world: World, robot: Robot, job: Job): boolean {
	const args = job.args as Args<'explore'>;
	if ('treasure' in args) return runLead(world, robot, job, args.treasure);
	if (!arrive(world, robot, args.to)) return false;
	tell(world, robot, job, (args.place && SEEN[args.place]) ?? 'hereItIs');
	robot.pause = WORK * 2;
	return true;
}

export function runTalk(world: World, robot: Robot, job: Job): boolean {
	tell(world, robot, job, (job.args as Args<'talk'>).line);
	return true;
}

/** Piilu picks up a pile of blocks where it stands and carries it to the build. */
export function runTransport(world: World, robot: Robot, job: Job): boolean {
	if (job.step === 0) {
		job.step = 1; // the pile is on its head from now on
		tell(world, robot, job, 'carrying');
	}
	if (!arrive(world, robot, (job.args as Args<'transport'>).to)) return false;
	tell(world, robot, job, 'delivered');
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
	if ('bed' in args) return runBed(world, robot, job);
	const spots = 'at' in args ? [args.at] : ringAround(args.around);
	const at = spots[job.step];
	if (!arrive(world, robot, at)) return false;
	robot.activity = 'idle';
	if (waiting(world, job)) return false; // at the first spot, until Kopp is done
	if (job.step === 0) tell(world, robot, job, 'planting');
	const colors = [FLOWERS[job.step % FLOWERS.length]];
	const { buildId } = job;
	apply(
		world,
		{ t: 'placeObject', def: 'flower', at, rot: 0, size: 'M', colors, buildId },
		groupOf(job)
	);
	robot.activity = 'working';
	robot.aim = at;
	robot.pause = WORK;
	if (++job.step < spots.length) return false;
	tell(world, robot, job, 'done1');
	if (job.source !== 'schedule')
		remember(world, robot.id, { kind: 'planted', what: 'flower', with: 'child' });
	return true;
}
