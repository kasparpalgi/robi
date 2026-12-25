import type { Size } from '#lib/shared/save.ts';

// What an object in the catalogue is made of (doc/plan/05-data-models.md › Catalogue). Objects are
// drawn from primitive parts, with no model files. Coordinates are in blocks, from the corner of the
// footprint (x right, y up, z towards the front), and a part's `at` is its centre.

type V = readonly [number, number, number];
/** A collision box inside the footprint: min x, y, z then max x, y, z. */
export type Box6 = readonly [number, number, number, number, number, number];

export type Shape = 'box' | 'cylinder' | 'sphere' | 'cone' | 'pyramid' | 'wedge'; // a wedge is high at its back (−z)

export interface Part {
	shape: Shape;
	at: V;
	size: V; // the width, height and depth of the part's box
	rot?: V; // radians
	slot?: number; // a colour slot the child can change…
	hex?: number; // …or a fixed colour
	when?: 'on' | 'off' | 1 | 2 | 3; // drawn only while state.on is set / not set / state.stage ≥ n
	glow?: boolean; // shines in its own colour
	letter?: boolean; // has state.letter (a character code) on every side
}

export const CATEGORIES = ['loodus', 'talu', 'mänguväljak', 'sõidukid', 'maja', 'lõbus'] as const;
export type Category = (typeof CATEGORIES)[number];

/**
 * What a tap does. The first group changes the object's `state` or the avatar (sim/catalog/actions.ts);
 * the second only plays an animation (render/anim.ts).
 */
export type TapAction =
	| 'toggle' // state.on flips: a door opens, a lamp lights
	| 'grow' // state.stage: plant, water, wait a night, harvest (sim/farm.ts)
	| 'open' // a treasure chest (sim/treasure.ts)
	| 'slideAvatar'
	| 'swingAvatar'
	| 'trampoline'
	| 'nap'
	| 'shake'
	| 'bounce'
	| 'spin'
	| 'roll'
	| 'wave'
	| 'splash'
	| 'drive'
	| 'float'
	| 'rise'
	| 'launch';

export interface ObjectDef {
	id: string;
	nameEt: string;
	voiceId: string;
	category: Category;
	parts: readonly Part[];
	colors: readonly number[]; // the default palette index of each colour slot
	colorSlots: number;
	sizes: readonly Size[];
	tap: TapAction;
	footprint: V; // whole blocks before rotation: x, height, z
	boxes?: readonly Box6[]; // what is solid, if less than the whole footprint
	shut?: readonly Box6[]; // solid too while state.on is not set: a closed door
	seats?: readonly [V, V]; // of a car or a boat: the driver's and the one beside it (sim/drive/)
	floats?: boolean; // goes on water
	seat?: V; // where the avatar sits, stands or lies for a ride
	exit?: V; // where a slide ends
	burst?: readonly number[]; // colours of what flies out when tapped
	hidden?: boolean; // not in the picture catalogue: part of the island, or a letter block
}
