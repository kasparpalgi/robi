import type { Job, Vec3 } from '#lib/shared/save.ts';
import type { Robot, World } from '../world.ts';
import { planOf } from './buildJob.ts';
import type { Args } from './capabilities.ts';
import { arrive } from './walk.ts';

/** Goes to the build and stays there until it is done. The pieces go in from runBuild. */
export function runHelp(world: World, robot: Robot, job: Job): boolean {
	const { task } = job.args as Args<'help'>;
	const build = world.robots.flatMap((r) => r.queue).find((j) => j.id === task);
	if (!build) return true;
	const { min, max } = planOf(build).box;
	// Beside the front corners, where the child sees it: Tilk on the right, Piilu on the left.
	const spot: Vec3 = [robot.id === 'tilk' ? max[0] : min[0] - 1, min[1], max[2] - 1];
	if (!arrive(world, robot, spot)) return false;
	robot.activity = build.step ? 'working' : 'idle';
	job.step = 1;
	return false;
}
