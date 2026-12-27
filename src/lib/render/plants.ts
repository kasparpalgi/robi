import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { SIZE } from '#lib/sim/world.ts';

// What grows on the meadow (meadow.ts), from a few triangles each: tufts of grass, flowers and pebbles, and where which of them is.

const [SX] = SIZE;
type V = readonly [number, number, number];

/** Always the same number for the same `i`, 0..1. */
export const some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5453) % 1;

/** Triangles in their own colours. All look up, so that the sun lights them like the ground, and they are seen from both sides. */
function shape(triangles: [V, V, V, number, number][]) {
	const [at, up, colors]: number[][] = [[], [], []];
	const color = new Color();
	for (const [a, b, c, low, high] of triangles)
		for (const corners of [
			[a, b, c],
			[b, a, c]
		])
			for (const [i, corner] of corners.entries()) {
				at.push(...corner);
				up.push(0, 1, 0);
				colors.push(...color.setHex(i < 2 ? low : high).toArray());
			}
	return new BufferGeometry()
		.setAttribute('position', new Float32BufferAttribute(at, 3))
		.setAttribute('normal', new Float32BufferAttribute(up, 3))
		.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

type Triangle = Parameters<typeof shape>[0][number];
/** Blades of grass round a place, dark at the ground and light at the top. */
const blades = (x: number, z: number, count: number, high: number): Triangle[] =>
	Array.from({ length: count }, (_, i) => {
		const a = (i / count) * Math.PI * 2 + x * 9;
		const [dx, dz] = [Math.cos(a), Math.sin(a)];
		const [px, pz] = [x + dx * 0.04, z + dz * 0.04];
		const tall = high * (0.7 + 0.5 * some(i + x * 50));
		return [
			[px - dz * 0.035, 0, pz + dx * 0.035],
			[px + dz * 0.035, 0, pz - dx * 0.035],
			[px + dx * 0.13, tall, pz + dz * 0.13],
			0x5aa854,
			0xb9ec9c
		];
	});

/** A flower with five petals on a stem. */
function bloom(x: number, z: number, high: number, petal: number, middle: number): Triangle[] {
	const corner = (a: number, r: number, y = high): V => [
		x + Math.cos(a) * r,
		y,
		z + Math.sin(a) * r
	];
	const petals = [0, 1, 2, 3, 4].flatMap((i): Triangle[] => {
		const a = (i / 5) * Math.PI * 2 + x * 7;
		const [left, right] = [corner(a - 0.52, 0.1), corner(a + 0.52, 0.1)];
		const [far, tip] = [corner(a - 0.24, 0.155), corner(a + 0.24, 0.155)];
		return [
			[left, right, corner(a, 0.01, high - 0.02), petal, petal],
			[left, right, far, petal, petal],
			[right, tip, far, petal, petal]
		];
	});
	const heart = [0, 1, 2].map((i): Triangle => [
		corner(i * 2.1, 0.05, high + 0.03),
		corner(i * 2.1 + 2.1, 0.05, high + 0.03),
		[x, high + 0.05, z],
		middle,
		middle
	]);
	const stem: Triangle = [[x - 0.015, 0, z], [x + 0.015, 0, z], [x, high, z], 0x5da356, 0x7cc576];
	return [stem, ...petals, ...heart];
}
const flowers = (petal: number, middle = 0xffd23f) =>
	shape([
		...bloom(-0.2, 0.12, 0.27, petal, middle),
		...bloom(0.16, -0.2, 0.2, petal, middle),
		...blades(0.2, 0.22, 4, 0.17),
		...blades(-0.05, -0.1, 4, 0.2)
	]);

/** A flat stone with five sides. */
const pebble = (x: number, z: number, r: number, color: number): Triangle[] =>
	[0, 1, 2, 3, 4].flatMap((i): Triangle[] => {
		const at = (k: number, out: number, y: number): V => {
			const a = (k / 5) * Math.PI * 2 + x * 5;
			return [x + Math.cos(a) * r * out, y, z + Math.sin(a) * r * out * 0.8];
		};
		const [low, high] = [new Color(color).multiplyScalar(0.7).getHex(), color];
		return [
			[at(i, 1, 0), at(i + 1, 1, 0), at(i, 0.7, r * 0.6), low, high],
			[at(i, 0.7, r * 0.6), at(i + 1, 0.7, r * 0.6), at(i + 1, 1, 0), high, low],
			[at(i, 0.7, r * 0.6), at(i + 1, 0.7, r * 0.6), [x, r * 0.72, z], high, high]
		];
	});

/** All that grows, and the pebbles: in the order of the numbers of `plantOf`. */
export const plants = () => [
	shape([...blades(-0.22, 0.14, 6, 0.24), ...blades(0.2, -0.17, 5, 0.19)]),
	flowers(0xffffff),
	flowers(0xffe45c, 0xff9a3c),
	flowers(0xff9fcb),
	flowers(0xa9b4ff),
	shape([...pebble(-0.14, 0.1, 0.11, 0xd6d3cc), ...pebble(0.12, 0.2, 0.07, 0xc4bfb6)])
];
const [TUFT, FIRST_FLOWER, PEBBLES] = [0, 1, 5];

/** What grows in a column, if it can: flowers in patches, and grass thicker here than there. */
export function plantOf(x: number, z: number): number | null {
	const i = x + SX * z;
	const dice = some(i);
	const patch = Math.sin(x * 0.33 + 1.7) + Math.cos(z * 0.29 + x * 0.11);
	if (patch > 0.95 && dice < 0.42)
		return FIRST_FLOWER + (Math.floor(x / 9 + some(Math.floor(z / 7)) * 4) % 4);
	if (dice > 0.965) return PEBBLES;
	return dice < 0.46 + 0.16 * Math.sin(x * 0.21 - z * 0.27) ? TUFT : null;
}
