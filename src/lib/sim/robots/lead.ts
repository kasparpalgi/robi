import type { Job } from '#lib/shared/save.ts';
import { cellOf } from '../path.ts';
import { nearestPlayer } from '../players.ts';
import { beside } from '../spots.ts';
import { chestOf } from '../treasure.ts';
import type { Robot, World } from '../world.ts';
import { say } from './speak.ts';
import { arrive } from './walk.ts';
import { hypot } from '../hypot.ts';

// Piilu has found a treasure. It goes to look, comes to tell the child, and leads the way, waiting
// whenever the child falls behind. A child who does not come loses nothing: Piilu asks another day.

const NEAR = 4; // blocks: close enough to talk
const LEASH = 7; // it stops when the child is further behind than this
const PATIENCE = 60 * 20; // ticks it waits, all in all
export const LEADING = 2; // the job's step while it shows the way (the renderer adds sparkles)

export function runLead(world: World, robot: Robot, job: Job, what: string): boolean {
	const chest = chestOf(world, what);
	if (!chest || chest.state?.on) return true; // open already
	const spot = beside(world, chest.at);
	const child = nearestPlayer(world, robot.pos).pos;
	const far = hypot(child[0] - robot.pos[0], child[2] - robot.pos[2]);
	const waits = () => {
		robot.activity = 'idle';
		return ++robot.wait > PATIENCE;
	};
	switch (job.step) {
		case 0:
			if (arrive(world, robot, spot)) job.step++;
			return false;
		case 1: {
			// Towards the child. A new way only when the child has moved on from where it was.
			const [x, , z] = robot.goal ?? chest.at;
			const moved = hypot(child[0] - x, child[2] - z) > NEAR;
			const there = arrive(world, robot, moved || !robot.goal ? cellOf(child) : robot.goal);
			if (!there && far > NEAR) return false;
			say(world, robot, 'found');
			job.step = LEADING;
			return false;
		}
		case LEADING:
			if (far > LEASH) {
				if (robot.wait === 0) say(world, robot, 'followMe');
				return waits();
			}
			if (!arrive(world, robot, spot)) return false;
			say(world, robot, 'openChest');
			job.step++;
			return false;
		default:
			robot.aim = chest.at;
			return waits();
	}
}
