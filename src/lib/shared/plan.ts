import { z } from 'zod';
import { blueprints } from '#lib/sim/blueprints/index.ts';
import { catalog } from '#lib/sim/catalog/index.ts';
import { RobotId } from './save.ts';

// The AI plan, the answer of `/api/ai/plan` (doc/plan/05-data-models.md › The AI plan). It is also the
// JSON schema the model must answer in, so it keeps to what structured outputs allow: every field is
// required (an empty list means none), no maps, and ids are enums of the catalogue, so the model
// cannot name a thing that does not exist. Ranges (`.max`) are checked here, after the answer.

export const TEMPLATES = Object.keys(blueprints) as [string, ...string[]];
export const DEFS = Object.keys(catalog).filter((id) => !catalog[id].hidden) as [
	string,
	...string[]
];
export const SIDES = ['none', 'north', 'east', 'south', 'west', 'top'] as const;
export const SAY_MAX = 140;

const PlanPart = z.object({
	template: z.enum(TEMPLATES),
	// The blueprint's parameters, by name. Numbers are written as digits: { name: "w", value: "6" }.
	params: z.array(z.object({ name: z.string(), value: z.string() })).max(8),
	// Where it stands, in blocks from the first part. Ignored when it is attached.
	x: z.int().min(-30).max(30),
	z: z.int().min(-30).max(30),
	// Attached to the side of an earlier part (its index in `parts`), or "none".
	attach: z.enum(SIDES),
	to: z.int().min(0).max(11)
});
export type PlanPart = z.infer<typeof PlanPart>;

export const Plan = z
	.object({
		robot: RobotId,
		intent: z.enum(['build', 'plant', 'explore', 'transport', 'help', 'talk', 'approximate']),
		say: z.string().min(1).max(SAY_MAX), // Estonian, read aloud
		build: z.object({ name: z.string().max(40), parts: z.array(PlanPart).max(12) }),
		objects: z.array(z.object({ def: z.enum(DEFS), count: z.int().min(1).max(10) })).max(10),
		helpers: z
			.array(
				z.object({
					robot: RobotId,
					cap: z.enum(['plant', 'transport']),
					what: z.enum(['flower', 'tree', 'blocks'])
				})
			)
			.max(2)
	})
	.superRefine((plan, ctx) => {
		// "Kas ehitan sulle raketi?" needs the rocket in the plan, or ✔ would build nothing.
		const makes = plan.build.parts.length + plan.objects.length;
		if (!makes && ['build', 'plant', 'approximate'].includes(plan.intent))
			ctx.addIssue({ code: 'custom', path: ['build'], message: 'nothing to build' });
		plan.build.parts.forEach((part, i) => {
			if (part.attach !== 'none' && part.to >= i)
				ctx.addIssue({
					code: 'custom',
					path: ['build', 'parts', i, 'to'],
					message: 'attach to an earlier part'
				});
			if (!blueprints[part.template].params.safeParse(paramsOf(part)).success)
				ctx.addIssue({
					code: 'custom',
					path: ['build', 'parts', i, 'params'],
					message: 'bad params'
				});
		});
	});
export type Plan = z.infer<typeof Plan>;

/** The answer of `/api/ai/talk`. `wish`: the child asked for something to be made, so it needs a plan instead. */
export const Talk = z.object({ say: z.string().min(1).max(SAY_MAX), wish: z.boolean() });
export type Talk = z.infer<typeof Talk>;

/** A part's parameters as the blueprint takes them: digits become numbers. */
export const paramsOf = (part: Pick<PlanPart, 'params'>): Record<string, string | number> =>
	Object.fromEntries(
		part.params.map(({ name, value }) => [name, /^-?\d+$/.test(value) ? Number(value) : value])
	);
