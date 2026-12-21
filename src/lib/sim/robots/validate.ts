import { Capability } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import { blocked, fits } from '../collide.ts';
import type { Reason } from '../rules.ts';
import { SIZE, inBounds, type World } from '../world.ts';
import { ARGS, CAPS, isReady } from './capabilities.ts';

// The simulation decides what a task may do (doc/plan/04-ai-agents.md): an unknown blueprint,
// parameters out of range, a capability the robot lacks or a spot that is taken are refused, with a
// reason, before anything changes.

/** A job as the child, a schedule or an AI plan asks for it. */
export interface Task {
	cap: string;
	args: unknown;
}
type Ready = keyof typeof ARGS;
export type Parsed = { cap: Ready; args: Record<string, unknown>; plan?: Plan };

/** Checks a task's shape, without the world: its capability, its arguments and its blueprint. */
export function parseTask(task: Task): Parsed | Reason {
	const cap = Capability.safeParse(task.cap);
	if (!cap.success) return 'unknownCap';
	if (!isReady(cap.data)) return 'notYet';
	const args = ARGS[cap.data].safeParse(task.args);
	if (!args.success) return 'badArgs';
	if (!('blueprint' in args.data)) return { cap: cap.data, args: args.data };
	const { blueprint, params, at, rot } = args.data;
	const plan = expand(blueprint, params, at, rot);
	return typeof plan === 'string' ? plan : { cap: cap.data, args: args.data, plan };
}

/** Can this robot do this task now? The parsed task when it can, a reason when not. Changes nothing. */
export function validate(world: World, robotId: string, task: Task): Reason | Parsed {
	const robot = world.robots.find((r) => r.id === robotId);
	if (!robot) return 'unknownRobot';
	if (!(CAPS[robot.id] as readonly string[]).includes(task.cap))
		return Capability.safeParse(task.cap).success ? 'cannot' : 'unknownCap';
	const parsed = parseTask(task);
	if (typeof parsed === 'string') return parsed;
	const { args, plan } = parsed;
	if (plan) return checkSite(world, plan) ?? parsed;
	const at = (args.to ?? args.at) as number[] | undefined;
	return at && !inBounds(at) ? 'outOfBounds' : parsed;
}

/** Is the whole build inside the world, on free cells? */
export function checkSite(world: World, plan: Plan): Reason | null {
	const { min, max } = plan.box;
	if (min.some((v) => v < 0) || max.some((v, i) => v > SIZE[i])) return 'outOfBounds';
	for (const [[x, y, z]] of plan.blocks)
		if (blocked(world, { min: [x, y, z], max: [x + 1, y + 1, z + 1] })) return 'noRoom';
	for (const o of plan.objects) if (!fits(world, { ...o, id: '' })) return 'noRoom';
	return null;
}
