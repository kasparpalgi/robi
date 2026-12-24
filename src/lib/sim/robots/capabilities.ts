import { z } from 'zod';
import { Rot, Vec3, type Capability, type RobotId } from '#lib/shared/save.ts';
import { PLACES } from '../places.ts';

// What each robot can do, and what each capability needs to know (doc/plan/04-ai-agents.md ›
// Capabilities). A robot can only use the capabilities on its own list: Kopp cannot plant.

export const CAPS: Record<RobotId, readonly Capability[]> = {
	kopp: ['move', 'build', 'transport', 'talk', 'help'],
	tilk: ['move', 'plant', 'water', 'harvest', 'collect', 'talk', 'help'],
	piilu: ['move', 'explore', 'collect', 'transport', 'talk', 'help']
};

const Bed = z.object({ bed: z.string() }); // a carrot bed's object id
const Box = z.object({ min: Vec3, max: Vec3 });
const Part = z.object({
	blueprint: z.string(),
	params: z.record(z.string(), z.unknown()).default({}),
	at: Vec3,
	rot: Rot.default(0)
});

/** The arguments of each capability. The ones not here (collect, create) come later. */
export const ARGS = {
	move: z.object({ to: Vec3 }),
	explore: z
		.object({ to: Vec3, place: z.enum(PLACES).optional() })
		.or(z.object({ treasure: z.string() })), // leads the child to it
	talk: z.object({
		line: z.string().regex(/^(kopp|tilk|piilu)\.\w+$/),
		at: Vec3.optional(), // goes there first: what the line is about
		shrug: z.boolean().optional()
	}),
	// `more` and `objects`: the rest of an AI plan. A plan of objects only (a rocket) has no blueprint.
	build: Part.partial({ blueprint: true, at: true }).extend({
		more: z.array(Part).max(11).default([]),
		objects: z
			.array(z.object({ def: z.string(), at: Vec3 }))
			.max(24)
			.default([])
	}),
	transport: z.object({ what: z.literal('blocks'), to: Vec3 }),
	plant: z.union([
		z.object({ what: z.enum(['flower', 'tree', 'carrot']), at: Vec3 }), // carrots get a new bed
		z.object({ what: z.literal('flower'), around: Box }), // a ring of flowers round a build
		z.object({ what: z.literal('carrot'), bed: z.string() })
	]),
	water: Bed,
	harvest: Bed,
	help: z.object({ task: z.string() }) // the id of the build job to help with
} satisfies Partial<Record<Capability, z.ZodType>>;

export type Args<C extends keyof typeof ARGS> = z.output<(typeof ARGS)[C]>;
export const isReady = (cap: Capability): cap is keyof typeof ARGS => Object.hasOwn(ARGS, cap);
