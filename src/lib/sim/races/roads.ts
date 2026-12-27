import type { RoadKind } from '#lib/shared/garage.ts';

// The roads of the rally (rally.ts), as data: the rules and what is drawn (render/rally/) both come from these numbers.
// Rows are counted from the far end, and `from` and `to` are blocks off the middle of the road (-3..3). All are as long, and a lap is six gates.
// Nothing ever stands in the middle: a small child who only taps, or only holds ↑, gets there.

export const FAR = 4;
export const HOME = 46;

export interface Patch {
	from: number;
	to: number;
	z: readonly [number, number]; // the first and the last row
}
export interface Road {
	/** The rows of the gates in one lap, there and back. The last one is the finish. */
	gates: readonly number[];
	/** What stops a car. A gap is the air beside a bridge. */
	walls: readonly (Patch & { is: 'tyres' | 'snow' | 'cactus' | 'gap' })[];
	/** Soft or slippery ground: how fast one goes there, and how much of its way a car still turns in a tick (1: all). */
	soft: { is: 'mud' | 'ice' | 'sand'; pace: number; grip: number; at: readonly Patch[] };
	/** They push a car. */
	arrows: readonly Patch[];
	/** The top of the hump across the whole road. */
	hump: number;
	/** They fly when a car touches them. */
	cones: readonly (readonly [off: number, row: number])[];
}

const there = (a: number, b: number) => [a, b, FAR, b, a, HOME];

export const ROADS: Record<RoadKind, Road> = {
	forest: {
		gates: there(32, 18),
		walls: [
			{ is: 'tyres', from: -3, to: -1, z: [41, 41] },
			{ is: 'tyres', from: 1, to: 3, z: [37, 37] }
		],
		soft: { is: 'mud', pace: 0.5, grip: 1, at: [{ from: -1, to: 3, z: [24, 27] }] },
		arrows: [
			{ from: -3, to: -2, z: [25, 26] },
			{ from: 2, to: 3, z: [33, 34] },
			{ from: -3, to: -2, z: [8, 9] }
		],
		hump: 12.5,
		cones: [
			[-2, 37],
			[-2, 30],
			[-1, 30],
			[1, 21],
			[2, 21],
			[2, 7]
		]
	},
	snow: {
		gates: there(34, 19),
		walls: [
			{ is: 'snow', from: 1, to: 3, z: [41, 41] },
			{ is: 'snow', from: -3, to: -1, z: [38, 38] }
		],
		soft: {
			is: 'ice',
			pace: 0.6,
			grip: 0.12,
			at: [
				{ from: -3, to: 1, z: [24, 29] },
				{ from: -1, to: 3, z: [7, 8] }
			]
		},
		arrows: [
			{ from: 2, to: 3, z: [26, 27] },
			{ from: -3, to: -2, z: [35, 36] },
			{ from: -3, to: -2, z: [7, 8] }
		],
		hump: 14.5,
		cones: [
			[2, 38],
			[1, 32],
			[2, 32],
			[-2, 22],
			[-1, 22],
			[2, 5]
		]
	},
	desert: {
		gates: there(34, 22),
		walls: [
			{ is: 'cactus', from: -2, to: -2, z: [42, 42] },
			{ is: 'cactus', from: 2, to: 2, z: [40, 40] },
			{ is: 'cactus', from: -1, to: -1, z: [38, 38] },
			{ is: 'gap', from: -3, to: -2, z: [25, 30] },
			{ is: 'gap', from: 2, to: 3, z: [25, 30] }
		],
		soft: { is: 'sand', pace: 0.5, grip: 1, at: [{ from: -3, to: 1, z: [15, 18] }] },
		arrows: [
			{ from: 2, to: 3, z: [16, 17] },
			{ from: 2, to: 3, z: [36, 37] },
			{ from: -3, to: -2, z: [6, 7] }
		],
		hump: 10.5,
		cones: [
			[-2, 36],
			[-1, 33],
			[1, 33],
			[-2, 20],
			[-1, 20],
			[2, 7]
		]
	}
};

export const isIn = ({ from, to, z }: Patch, off: number, dz: number) =>
	off >= from && off < to + 1 && dz >= z[0] && dz < z[1] + 1;
/** The bridge of a road, if it has one: the rows that it goes over. */
export const bridgeOf = ({ walls }: Road) => walls.find((w) => w.is === 'gap')?.z ?? null;
