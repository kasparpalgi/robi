import type { Job } from '#lib/shared/save.ts';
import type { Robot, World } from '../world.ts';
import { runBuild } from './buildJob.ts';
import type { ARGS } from './capabilities.ts';
import { runHelp } from './helpJob.ts';
import { runBed } from './bedJob.ts';
import { runExplore, runMove, runPlant, runTalk, runTransport } from './jobs.ts';
import { live } from './schedule.ts';

// A robot's brain (doc/plan/04-ai-agents.md › Robot brain): a small state machine over its job
// queue. idle → walking → working → idle, one tick at a time. Fixed rules, no AI.

type Runner = (world: World, robot: Robot, job: Job) => boolean;
const runners: Record<keyof typeof ARGS, Runner> = {
	move: runMove,
	explore: runExplore,
	talk: runTalk,
	build: runBuild,
	transport: runTransport,
	plant: runPlant,
	water: runBed,
	harvest: runBed,
	help: runHelp
};

export function tickRobots(world: World) {
	for (const robot of world.robots) think(world, robot);
}

function think(world: World, robot: Robot) {
	if (robot.pause > 0) {
		robot.pause--;
		return;
	}
	const job = robot.queue[0];
	if (!job) {
		robot.activity = 'idle';
		robot.aim = null;
		if (world.living && !world.intro) live(world, robot); // nothing to do: on with its own day
		return;
	}
	if (!runners[job.cap as keyof typeof ARGS](world, robot, job)) return;
	robot.queue.shift();
	robot.goal = null;
	robot.path = [];
	robot.wait = 0;
	if (!robot.pause) robot.aim = null;
}
