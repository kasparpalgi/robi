import { Capability, type Rot, type Vec3 } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import { defOf } from '../catalog/index.ts';
import { blocked, fits, objectBox } from '../collide.ts';
import type { Reason } from '../rules.ts';
import { SIZE, inBounds, type World } from '../world.ts';
import { ARGS, CAPS, isReady } from './capabilities.ts';
import { toHelp } from './help.ts';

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
	if (!('more' in args.data)) return { cap: cap.data, args: args.data };
	const { blueprint, at, params, rot, more, objects } = args.data;
	const first = blueprint && at ? [{ blueprint, at, params, rot }] : [];
	const plan = expandAll([...first, ...more], objects);
	return typeof plan === 'string' ? plan : { cap: cap.data, args: args.data, plan };
}

export const MAX_BLOCKS = 2000;
export const MAX_OBJECTS = 30;

type Part = { blueprint: string; params: unknown; at: Vec3; rot: Rot };
/** Blueprints and objects as one build, from the bottom row up. Parts must not share a cell. */
function expandAll(parts: Part[], things: { def: string; at: Vec3 }[]): Plan | Reason {
	const plans: Plan[] = [];
	for (const { def: defId, at } of things) {
		const def = defOf(defId);
		if (!def || def.hidden) return 'unknownDef';
		const piece = { defId, at, rot: 0 as const, size: 'M' as const, colors: [] };
		plans.push({ blocks: [], objects: [piece], box: objectBox({ ...piece, id: '' }) });
	}
	for (const { blueprint, params, at, rot } of parts) {
		const plan = expand(blueprint, params, at, rot);
		if (typeof plan === 'string') return plan;
		plans.push(plan);
	}
	if (!plans.length) return 'badArgs';
	if (plans.length === 1) return plans[0];
	const blocks = plans.flatMap((p) => p.blocks);
	const objects = plans.flatMap((p) => p.objects);
	if (blocks.length > MAX_BLOCKS || objects.length > MAX_OBJECTS) return 'tooBig';
	if (new Set(blocks.map(([c]) => c.join())).size < blocks.length) return 'noRoom';
	blocks.sort(([a], [b]) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
	const boxes = plans.map((p) => p.box);
	const box = {
		min: [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]))) as Vec3,
		max: [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]))) as Vec3
	};
	return { blocks, objects, box };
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
	if (parsed.cap === 'help' && args.task !== toHelp(world, robot.id)) return 'nothingToHelp';
	const at = (args.to ?? args.at) as number[] | undefined;
	return at && !inBounds(at) ? 'outOfBounds' : parsed;
}

/** Is the whole build, moved by `by`, inside the world, on free cells? */
export function checkSite(world: World, plan: Plan, by: Vec3 = [0, 0, 0]): Reason | null {
	const { min, max } = plan.box;
	if (min.some((v, i) => v + by[i] < 0) || max.some((v, i) => v + by[i] > SIZE[i]))
		return 'outOfBounds';
	const move = (at: Vec3): Vec3 => [at[0] + by[0], at[1] + by[1], at[2] + by[2]];
	for (const [cell] of plan.blocks) {
		const [x, y, z] = move(cell);
		if (blocked(world, { min: [x, y, z], max: [x + 1, y + 1, z + 1] })) return 'noRoom';
	}
	for (const o of plan.objects) if (!fits(world, { ...o, at: move(o.at), id: '' })) return 'noRoom';
	return null;
}
