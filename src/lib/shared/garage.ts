import { z } from 'zod';

// What a child has for the rally (sim/races/rally.ts): its car, the road it drives on, and its own best runs. In its profile (profile.ts).

export const CarKind = z.enum(['buggy', 'truck', 'racer', 'fire', 'jam']);
export type CarKind = z.infer<typeof CarKind>;
/** How many stars of the races open a car. They only look different. */
export const STARS: Record<CarKind, number> = { buggy: 0, truck: 0, racer: 0, fire: 4, jam: 8 };
/** The colours to choose from, of the 12 in palette.blocks. */
export const CAR_COLORS = [6, 0, 1, 2, 4, 8, 9, 10] as const;
export const Car = z.object({
	kind: CarKind.default('buggy'),
	color: z.int().min(0).max(11).default(CAR_COLORS[0])
});
export type Car = z.infer<typeof Car>;

export const RoadKind = z.enum(['forest', 'snow', 'desert']);
export type RoadKind = z.infer<typeof RoadKind>;

const LONGEST = 600; // places: two minutes
/** Where a car was every few ticks: x, z, x, z … in tenths of a block from the corner of the course (sim/races/run.ts). */
export const Run = z
	.array(z.int().min(0).max(640))
	.max(2 * LONGEST)
	.refine((run) => run.length % 2 === 0);
export type Run = z.infer<typeof Run>;

export const Garage = z.object({
	car: Car.prefault({}),
	road: RoadKind.default('forest'),
	ghost: z.boolean().default(false), // the best run drives along
	best: z.partialRecord(RoadKind, z.tuple([Run, Run, Run])).default({}) // for each number of stars. Empty: none yet
});
export type Garage = z.infer<typeof Garage>;

/** A run that was won. Only a shorter one than the best takes its place. */
export function keepBest({ best }: Garage, road: RoadKind, level: number, run: Run) {
	const runs = (best[road] ??= [[], [], []]);
	const old = runs[level].length;
	if (run.length && run.length <= 2 * LONGEST && (!old || run.length < old)) runs[level] = run;
}
