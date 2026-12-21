import type { Job } from '#lib/shared/save.ts';
import { EMPTY, RIPE, SOWN, stageOf, tend } from '../farm.ts';
import { onceToday, type Robot, type World } from '../world.ts';
import { remember } from './memory.ts';
import { say, tell } from './speak.ts';
import { arrive } from './walk.ts';

// Tilk at a carrot bed: it sows, waters or harvests. Once a day it asks the child to water instead,
// and does it by itself when the child has something better to do.

const WORK = 20; // ticks of watering, sowing or picking
const PATIENCE = 30 * 20; // ticks it waits for the child
const BED: Record<string, [stage: number, line: string]> = {
	plant: [EMPTY, 'planting'],
	water: [SOWN, 'watering'],
	harvest: [RIPE, 'harvested']
};

export function runBed(world: World, robot: Robot, job: Job): boolean {
	const bed = world.objects.get((job.args as { bed: string }).bed);
	if (!bed) return true;
	const [stage, line] = BED[job.cap];
	const asked = robot.wait > 0;
	if (stageOf(bed) !== stage) {
		if (asked) {
			say(world, robot, 'growing'); // the child did it
			remember(world, robot.id, { kind: 'helped', what: 'carrot', with: 'child' });
		}
		return true;
	}
	if (!arrive(world, robot, bed.at)) return false;
	robot.aim = bed.at;
	const ask = job.cap === 'water' && job.source === 'schedule' && !world.calm;
	if (ask && !asked && job.step === 0 && onceToday(world, 'thirsty')) {
		say(world, robot, 'thirsty');
		robot.wait = 1;
	}
	if (robot.wait > 0 && robot.wait++ < PATIENCE) {
		robot.activity = 'idle';
		return false;
	}
	robot.wait = 0;
	robot.activity = 'working';
	if (job.step++ < WORK) return false;
	tend(world, bed, false);
	tell(world, robot, job, line);
	return true;
}
