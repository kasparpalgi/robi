import { P1, type Halted, type Job } from '#lib/shared/save.ts';
import type { Reason } from '../rules.ts';
import type { Robot, World } from '../world.ts';
import { byOf, halt } from './help.ts';
import { siteOf } from './site.ts';
import { say, tell } from './speak.ts';
import { validate, type Task } from './validate.ts';
import { padOf } from './walk.ts';

// The job queues: a new task, ✋ for everyone, and ↶ of a build. A build is split by skill, so the
// robots work together where the child can see it: Piilu brings a pile of blocks, Kopp builds,
// and Tilk plants flowers round it afterwards (doc/plan/04-ai-agents.md › Cooperation).

/** Gives a robot a task, or says why it cannot have it. */
export function assign(
	world: World,
	robotId: string,
	task: Task,
	source: Job['source'] = 'child',
	by = P1
): Reason | null {
	const parsed = validate(world, robotId, task);
	if (typeof parsed === 'string') return parsed;
	const robot = world.robots.find((r) => r.id === robotId)!;
	const job = (cap: Job['cap'], args: Record<string, unknown>, extra: Partial<Job> = {}): Job => ({
		id: `j${world.nextId++}`,
		source,
		cap,
		args,
		step: 0,
		...(by !== P1 && { by }),
		...extra
	});
	if (parsed.cap === 'help') {
		const { task } = parsed.args;
		const left = world.halted.find((h) => h.job.id === task)?.job;
		if (left) {
			const of = (h: Halted) => h.job.buildId === left.buildId;
			for (const h of world.halted.filter(of))
				enqueue(
					world.robots.find((r) => r.id === h.robot)!,
					h.job
				);
			world.halted = world.halted.filter((h) => !of(h));
		}
		const { buildId } = world.robots.flatMap((r) => r.queue).find((j) => j.id === task)!;
		// The builder itself only had to come back.
		if (!robot.queue.some((j) => j.id === task))
			enqueue(robot, job('help', parsed.args, { buildId }));
		return null;
	}
	if (!parsed.plan) {
		enqueue(robot, job(parsed.cap, parsed.args));
		return null;
	}
	// A job waits until no robot has its `after` job left, so a missing helper holds nobody up.
	const buildId = `b${world.nextId++}`;
	const carry = job('transport', { what: 'blocks', to: siteOf(parsed.plan.box).pile }, { buildId });
	const build = job('build', parsed.args, { buildId, after: carry.id });
	const plant = job(
		'plant',
		{ what: 'flower', around: parsed.plan.box },
		{ buildId, after: build.id }
	);
	const helper = (id: string, j: Job) => {
		const r = world.robots.find((r) => r.id === id);
		if (r) enqueue(r, j);
	};
	helper('piilu', carry);
	enqueue(robot, build);
	helper('tilk', plant);
	tell(world, robot, build, 'askPiilu');
	return null;
}

// The child first, then a look at something new, then the robot's own day.
const RANK: Record<Job['source'], number> = { child: 0, ai: 0, reaction: 1, schedule: 2 };

/**
 * A job goes ahead of the less important ones, and behind its equals. Help also goes ahead of what
 * waits for a build (Tilk's flowers), and never ahead of the blocks that a build waits for.
 */
function enqueue(robot: Robot, job: Job) {
	const i = robot.queue.findIndex(
		(j) => RANK[j.source] > RANK[job.source] || (job.cap === 'help' && j.after)
	);
	const at = i < 0 ? robot.queue.length : i;
	robot.queue.splice(at, 0, job);
	if (at === 0) drop(robot);
}

const STAY = 20 * 20; // ticks a robot stands still after ✋ before it goes back to its own day

/**
 * ✋: the robots that work for `by` stop and forget those jobs, or all of them when nobody else is there.
 * What is half built stays (↶ removes it, "Aita" finishes it).
 */
export function stopRobots(world: World, by = P1) {
	const others = [...world.players].some(([id, p]) => id !== by && !p.away);
	const stops = (j: Job) => !others || (RANK[j.source] === 0 && byOf(j) === by);
	if (!others || world.row?.by === by) world.row = null;
	halt(world, others ? by : undefined);
	const busy = world.robots.filter((r) => r.queue.some(stops));
	const asked = busy.filter((r) => r.queue.some((j) => RANK[j.source] === 0 && stops(j)));
	// Those at work for the one who taps answer. When none is, one speaks for all.
	for (const r of asked.length ? asked : busy.slice(0, 1)) say(world, r, 'stopped');
	for (const r of others ? busy : world.robots) {
		const [first] = r.queue;
		r.queue = r.queue.filter((j) => !stops(j));
		if (others && r.queue[0] === first) continue;
		drop(r);
		if (world.living && !r.queue.length) r.pause = STAY;
	}
}

/** ↶ took a build away: nobody goes on with it. */
export function cancelBuild(world: World, buildId: string) {
	world.halted = world.halted.filter((h) => h.job.buildId !== buildId);
	for (const r of world.robots) {
		const first = r.queue[0];
		r.queue = r.queue.filter((j) => j.buildId !== buildId);
		if (r.queue[0] !== first) drop(r);
	}
}

/** Forgets the way and the work in hand, so the next job starts afresh. */
export function drop(robot: Robot) {
	robot.goal = null;
	robot.path = [];
	robot.aim = null;
	robot.pause = 0;
	robot.wait = 0;
	robot.activity = 'idle';
}

/** The session is over: every robot leaves what it is doing and goes to its place at the station. */
export function sendHome(world: World) {
	world.living = false; // and stays there
	world.row = null;
	halt(world);
	for (const r of world.robots) {
		r.queue = [];
		drop(r);
		assign(world, r.id, { cap: 'move', args: { to: padOf(world, r.id) } }, 'schedule');
	}
}
