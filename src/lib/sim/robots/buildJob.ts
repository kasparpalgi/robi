import type { Job } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import type { Plan } from '../blueprints/index.ts';
import type { Robot, World } from '../world.ts';
import { say } from './orders.ts';
import { siteOf } from './site.ts';
import { parseTask } from './validate.ts';
import { arrive } from './walk.ts';

// A build: walk to the site, wait for Piilu's blocks, then put one piece a tick (20 a second) from
// the bottom row up, the objects last. `step` counts the pieces done, so a reload carries on.
// Every piece goes in with the build's id, so one ↶ takes the whole build away.

const plans = new WeakMap<Job, Plan>();
/** The build's blocks and objects, worked out once per job. */
export function planOf(job: Job): Plan {
	let plan = plans.get(job);
	if (!plan) plans.set(job, (plan = (parseTask(job) as { plan: Plan }).plan));
	return plan;
}

/** Is some robot still doing the job this one waits for? */
export const waiting = (world: World, job: Job) =>
	job.after !== undefined && world.robots.some((r) => r.queue.some((j) => j.id === job.after));

export function runBuild(world: World, robot: Robot, job: Job): boolean {
	const plan = planOf(job);
	const total = plan.blocks.length + plan.objects.length;
	if (job.step === 0) {
		if (!arrive(world, robot, siteOf(plan.box).stand)) return false;
		robot.activity = 'idle';
		if (waiting(world, job)) return false;
		say(world, robot, 'start');
	}
	robot.activity = 'working';
	const i = job.step++;
	if (i < plan.blocks.length) {
		const [at, block] = plan.blocks[i];
		if (i === 0 || plan.blocks[i - 1][0][1] !== at[1])
			world.events.push({ t: 'buildRow', robot: robot.id });
		robot.aim = at;
		apply(world, { t: 'placeBlock', at, block }, job.buildId); // a cell taken since: left as it is
	} else if (i < total) {
		const { defId: def, at, rot, size, colors } = plan.objects[i - plan.blocks.length];
		const { buildId } = job;
		robot.aim = at;
		apply(world, { t: 'placeObject', def, at, rot, size, colors, buildId }, buildId);
	}
	if (job.step === Math.floor(total / 2)) say(world, robot, 'halfway');
	if (job.step < total) return false;
	say(world, robot, 'done1');
	return true;
}
