import type { Job, Vec3 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import type { Box } from '../collide.ts';
import type { Place } from '../places.ts';
import { anyone } from '../players.ts';
import { tend } from '../farm.ts';
import { beside, rings } from '../spots.ts';
import { blockAt, buildingBlock, isSolid, type Robot, type World } from '../world.ts';
import { runBed } from './bedJob.ts';
import type { Args } from './capabilities.ts';
import { runLead } from './lead.ts';
import { groupOf, waiting } from './buildJob.ts';
import { remember } from './memory.ts';
import { PLANTS } from './menu.ts';
import { tell } from './speak.ts';
import { arrive } from './walk.ts';

// The smaller jobs. Each runs a tick at a time and returns true when it is done.

const WORK = 10; // ticks a robot spends on a small piece of work: half a second
const FLOWERS = [0, 9, 2, 8, 10]; // red, pink, yellow, purple, white
export const LOAD = [0, 4, 9]; // the colours of the blocks on a robot's head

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
	const { line, at, shrug } = job.args as Args<'talk'>;
	if (at && !arrive(world, robot, at)) return false;
	robot.activity = 'idle';
	tell(world, robot, job, line);
	if (shrug) {
		world.events.push({ t: 'shrug', robot: robot.id });
		robot.aim = at ?? null;
		robot.pause = WORK * 8; // as long as the line
	}
	return true;
}

/** Picks up a pile of blocks where the robot stands and carries it to a build, or to the child. */
export function runTransport(world: World, robot: Robot, job: Job): boolean {
	const { to } = job.args as Args<'transport'>;
	if (job.step === 0) {
		job.step = 1; // the pile is on its head from now on
		if (robot.id === 'piilu') tell(world, robot, job, 'carrying');
	}
	if (!arrive(world, robot, to)) return false;
	if (!job.buildId) unload(world, job, to);
	const line = job.buildId ? 'delivered' : robot.id === 'piilu' ? 'hereItIs' : 'done1';
	tell(world, robot, job, line);
	robot.pause = WORK;
	return true;
}

/** Blocks the child asked for: the three it carried, on the ground round the robot. */
function unload(world: World, job: Job, [x0, y, z0]: Vec3) {
	const left = [...LOAD];
	for (const [x, z] of rings(x0, z0, 1, 2)) {
		if (!left.length) return;
		const inside = (pos: readonly number[]) => Math.floor(pos[0]) === x && Math.floor(pos[2]) === z;
		if (anyone(world, inside) || !isSolid(blockAt(world, x, y - 1, z))) continue;
		const block = buildingBlock(left[0], 0);
		if (apply(world, { t: 'placeBlock', at: [x, y, z], block }, groupOf(job), job.by).ok)
			left.shift();
	}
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

/** Tilk plants something at a spot, or flowers one by one in a ring round a build. */
export function runPlant(world: World, robot: Robot, job: Job): boolean {
	const args = job.args as Args<'plant'>;
	if ('bed' in args) return runBed(world, robot, job);
	const spots = 'at' in args ? [args.at] : ringAround(args.around);
	const at = spots[job.step];
	if (!arrive(world, robot, 'at' in args ? beside(world, at) : at)) return false;
	robot.activity = 'idle';
	if (waiting(world, job)) return false; // at the first spot, until Kopp is done
	const next = robot.queue[1]; // of several plants, only the last is talked about
	const quiet = next?.cap === 'plant' && next.source === 'child' && !next.buildId;
	if (job.step === 0 && !quiet) tell(world, robot, job, 'planting');
	const def = PLANTS[args.what];
	const colors = def === 'flower' ? [FLOWERS[job.step % FLOWERS.length]] : [];
	const { buildId } = job;
	const id = `o${world.nextId}`;
	apply(
		world,
		{ t: 'placeObject', def, at, rot: 0, size: 'M', colors, buildId },
		groupOf(job),
		job.by
	);
	const bed = def === 'carrots' && world.objects.get(id);
	if (bed) tend(world, bed, true); // a new bed is sown at once
	robot.activity = 'working';
	robot.aim = at;
	robot.pause = WORK;
	if (++job.step < spots.length) return false;
	if (!quiet) tell(world, robot, job, 'done1');
	if (job.source !== 'schedule' && !bed)
		remember(world, robot.id, { kind: 'planted', what: args.what, with: 'child' });
	return true;
}
