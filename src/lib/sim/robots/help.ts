import { P1, type Job, type RobotId } from '#lib/shared/save.ts';
import type { Robot, World } from '../world.ts';

// "Aita" is always about a build the child asked for. While Kopp builds, another robot comes and builds
// beside it, so it goes twice as fast. When ✋ or the evening left a build half done, any robot's help
// brings the team back to finish it. (helpJob.ts is the helper at work.)

/** The player a job is for. */
export const byOf = (job: Job) => job.by ?? P1;

const isBuild = (j: Job) => j.cap === 'build' && j.source !== 'schedule';
const buildOf = (world: World) => world.robots.flatMap((r) => r.queue).find(isBuild);

const helps = (robot: Robot, build: Job) =>
	robot.queue.some((j) => j.cap === 'help' && j.args.task === build.id);

/** The build (its job's id) that this robot can help with right now, or null. */
export function toHelp(world: World, id: RobotId): string | null {
	const robot = world.robots.find((r) => r.id === id);
	const build = buildOf(world);
	if (robot && build && !robot.queue.includes(build)) return helps(robot, build) ? null : build.id;
	return world.halted.find((h) => isBuild(h.job))?.job.id ?? null;
}

/**
 * Robots are about to stop, those of `by` or all of them: each player's first build, if it has begun, is kept,
 * with what the others had left to do for it.
 */
export function halt(world: World, by?: string) {
	const builds = world.robots.flatMap((r) => r.queue).filter(isBuild);
	for (const owner of new Set(builds.map(byOf))) {
		const build = builds.find((j) => byOf(j) === owner)!;
		if ((by && owner !== by) || !build.step) continue;
		const left = world.robots.flatMap((r) =>
			r.queue
				.filter((j) => j.buildId === build.buildId && j.cap !== 'help')
				.map((job) => ({ robot: r.id, job }))
		);
		world.halted = [...world.halted.filter((h) => byOf(h.job) !== owner), ...left];
	}
}

/** The robots whose job right now is to help with a build. Step 0: still on the way there. */
export const helpersOf = (world: World, build: Job): Robot[] =>
	world.robots.filter(({ queue: [j] }) => j?.cap === 'help' && j.args.task === build.id);
