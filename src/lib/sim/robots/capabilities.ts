import { z } from 'zod';
import { Vec3, type Capability, type RobotId } from '#lib/shared/save.ts';

// What each robot can do, and what each capability needs to know (doc/plan/04-ai-agents.md ›
// Capabilities). A robot can only use the capabilities on its own list: Kopp cannot plant.

export const CAPS: Record<RobotId, readonly Capability[]> = {
	kopp: ['move', 'build', 'transport', 'talk', 'help'],
	tilk: ['move', 'plant', 'harvest', 'collect', 'talk', 'help'],
	piilu: ['move', 'explore', 'collect', 'transport', 'talk', 'help']
};

const Box = z.object({ min: Vec3, max: Vec3 });

/** The arguments of each capability. The ones not here (collect, harvest, help, create) come later. */
export const ARGS = {
	move: z.object({ to: Vec3 }),
	explore: z.object({ to: Vec3 }),
	talk: z.object({ line: z.string().regex(/^(kopp|tilk|piilu)\.\w+$/) }),
	build: z.object({
		blueprint: z.string(),
		params: z.record(z.string(), z.unknown()).default({}),
		at: Vec3
	}),
	transport: z.object({ what: z.literal('blocks'), to: Vec3 }),
	plant: z.object({ what: z.literal('flower'), at: Vec3 }).or(
		z.object({ what: z.literal('flower'), around: Box }) // a ring of flowers round a build
	)
} satisfies Partial<Record<Capability, z.ZodType>>;

export type Args<C extends keyof typeof ARGS> = z.output<(typeof ARGS)[C]>;
export const isReady = (cap: Capability): cap is keyof typeof ARGS => Object.hasOwn(ARGS, cap);
