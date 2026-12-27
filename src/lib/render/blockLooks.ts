import {
	BoxGeometry,
	Color,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type BufferGeometry,
	type Material
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BARK, DIRT, GRASS, ICE, ROCK, SAND, SNOW } from '#lib/sim/world.ts';
import { palette } from './palette.ts';
import { waterStuff } from './sea/water.ts';

// What the island's blocks are made of (chunks.ts): shapes, materials and shades.

/** The colours of the island's own blocks, in a few shades each. */
export const shades: Record<number, readonly number[]> = {
	[GRASS]: palette.grass,
	[SAND]: palette.sand,
	[DIRT]: palette.dirt,
	[ROCK]: palette.rock,
	[SNOW]: palette.snow,
	[ICE]: palette.ice,
	[BARK]: palette.bark
};

/** A small, fixed hash so neighbouring blocks get slightly different shades. */
export const hash = (x: number, y: number, z: number) =>
	((x * 73856093) ^ (y * 83492791) ^ (z * 19349663)) >>> 0;

export const lake = waterStuff([0.1, 0.5, 0.72], [0.22, 0.7, 0.86], 1.6, {
	transparent: true,
	opacity: 0.88
});

// One round step at the edges is enough: with two, an island had three times the triangles and half the pictures a second.
// One mesh per chunk and look: the island's own blocks, wood, stone, glass, candy, and the lake.
const rounded = (r: number) => new RoundedBoxGeometry(1, 1, 1, 1, r);
export const looks: {
	geometry: BufferGeometry;
	material: Material;
	dy: number;
	shadow: boolean;
}[] = [
	{
		geometry: rounded(0.08),
		material: new MeshStandardMaterial({ roughness: 0.9 }),
		dy: 0.5,
		shadow: true
	},
	{
		geometry: rounded(0.08),
		material: new MeshStandardMaterial({ roughness: 0.7 }),
		dy: 0.5,
		shadow: true
	}, // wood
	{
		geometry: rounded(0.02),
		material: new MeshStandardMaterial({ roughness: 1 }),
		dy: 0.5,
		shadow: true
	}, // stone
	{
		geometry: rounded(0.08),
		material: new MeshPhysicalMaterial({ roughness: 0.05, transparent: true, opacity: 0.45 }),
		dy: 0.5,
		shadow: false
	}, // glass
	{
		geometry: rounded(0.25),
		material: new MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }),
		dy: 0.5,
		shadow: true
	}, // candy
	{
		geometry: new BoxGeometry(1, 0.85, 1),
		material: lake.material,
		dy: 0.425,
		shadow: false
	}, // the lake's surface
	{
		geometry: new BoxGeometry(1, 1, 1),
		material: new MeshStandardMaterial({ roughness: 0.9 }),
		dy: 0.5,
		shadow: false
	} // what is only seen through a crack
];
export const [LAKE, BEHIND] = [looks.length - 2, looks.length - 1];

const light = new Color(palette.grass[1]);
/** The meadow is lighter here and darker there, and only a little of it from block to block: not a chequerboard. */
export function grassAt(to: Color, x: number, y: number, z: number) {
	const wave = Math.sin(x * 0.19 + 0.6) + Math.sin(z * 0.23 + x * 0.08) + Math.sin(y * 0.9);
	const k = 0.5 + wave * 0.16 + ((hash(x, y, z) % 5) - 2) * 0.05;
	return to.setHex(palette.grass[2]).lerp(light, Math.max(0, Math.min(1, k)));
}
