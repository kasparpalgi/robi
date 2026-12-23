import type { Box6, ObjectDef, Part } from './types.ts';

// Short ways to write an object's parts. A paint below 16 is a colour slot, anything else is a fixed hex colour.

type V = readonly [number, number, number];
type Extra = Pick<Part, 'rot' | 'when' | 'glow' | 'letter'>;
const paint = (c: number) => (c < 16 ? { slot: c } : { hex: c });
const part =
	(shape: Part['shape']) =>
	(at: V, size: V, c: number, extra: Extra = {}): Part => ({
		shape,
		at,
		size,
		...paint(c),
		...extra
	});

export const box = part('box');
export const cylinder = part('cylinder');
export const sphere = part('sphere');
export const cone = part('cone');
export const pyramid = part('pyramid');
export const wedge = part('wedge');

export const HEX = {
	wood: 0xa47551,
	darkWood: 0x7a5436,
	leaf: 0x62b066,
	white: 0xf5f0e6,
	stone: 0xbab8b3,
	dark: 0x44445a,
	water: 0x7cc3e6,
	glass: 0xbfe6f5,
	straw: 0xf2d36b,
	sand: 0xf2e2b0,
	soil: 0x8a6a4c,
	carrot: 0xff9a3c,
	gold: 0xffd966,
	red: 0xff6b6b
} as const;

type Spec = Omit<ObjectDef, 'voiceId' | 'colorSlots' | 'sizes'> & { sizes?: ObjectDef['sizes'] };

/** An object definition: the voice id and the number of colour slots follow from the rest. */
export const def = (s: Spec): ObjectDef => ({
	...s,
	voiceId: `obj.${s.id}`,
	colorSlots: s.colors.length,
	sizes: s.sizes ?? ['M']
});

export const ALL_SIZES = ['S', 'M', 'L'] as const;
export const boxes = (...b: Box6[]) => b;
