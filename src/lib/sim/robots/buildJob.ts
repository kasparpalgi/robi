import type { Job } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import type { Plan } from '../blueprints/index.ts';
import { placeNear } from '../places.ts';
import type { Robot, World } from '../world.ts';
import type { Args } from './capabilities.ts';
import { helpersOf } from './help.ts';
import { remember } from './memory.ts';
import { react } from './reactions.ts';
import { siteOf } from './site.ts';
import { say, tell } from './speak.ts';
import { parseTask } from './validate.ts';
import { arrive } from './walk.ts';

// A build: walk to the site, wait for Piilu's blocks, then put one piece a tick (20 a second) from
// the bottom row up, the objects last. Each helper puts one more. `step` counts the pieces done, so a reload carries on.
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

/** The undo entry a job's pieces go in. None for what a robot makes by itself. */
export const groupOf = (job: Job) => (job.source === 'schedule' ? null : (job.buildId ?? job.id));

/** One robot puts the build's next piece in. */
function putPiece(world: World, robot: Robot, job: Job, plan: Plan) {
	const i = job.step++;
	if (i < plan.blocks.length) {
		const [at, block] = plan.blocks[i];
		if (i === 0 || plan.blocks[i - 1][0][1] !== at[1])
			world.events.push({ t: 'buildRow', robot: robot.id });
		robot.aim = at;
		apply(world, { t: 'placeBlock', at, block }, groupOf(job), job.by); // a cell taken since: left as it is
	} else {
		const { defId: def, at, rot, size, colors } = plan.objects[i - plan.blocks.length];
		const { buildId } = job;
		robot.aim = at;
		apply(world, { t: 'placeObject', def, at, rot, size, colors, buildId }, groupOf(job), job.by);
	}
}

export function runBuild(world: World, robot: Robot, job: Job): boolean {
	const plan = planOf(job);
	const total = plan.blocks.length + plan.objects.length;
	if (!arrive(world, robot, siteOf(plan.box).stand)) return false; // also when it comes back to a half-built one
	robot.activity = 'idle';
	const helpers = helpersOf(world, job);
	if (helpers.some((r) => r.queue[0].step === 0)) return false; // together, so that the child sees them help
	if (job.step === 0) {
		if (waiting(world, job)) return false;
		tell(world, robot, job, 'start');
	}
	robot.activity = 'working';
	for (const hand of [robot, ...helpers]) {
		if (job.step === total) break;
		putPiece(world, hand, job, plan);
		if (job.step === Math.floor(total / 2)) tell(world, robot, job, 'halfway');
	}
	if (job.step < total) return false;
	tell(world, robot, job, 'done1');
	if (helpers.length) say(world, robot, 'thanks');
	const { blueprint, objects } = job.args as Args<'build'>;
	const what = blueprint ?? objects[0].def;
	const { min } = plan.box;
	const own = job.source === 'schedule';
	world.events.push({ t: 'built', min, max: plan.box.max, asked: !own });
	remember(world, robot.id, {
		kind: 'built',
		what,
		near: placeNear(world, min),
		...(!own && { with: 'child' })
	});
	if (!own) react(world, what, min, robot.id);
	return true;
}
