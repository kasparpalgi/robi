import { WATER } from '../world.ts';
import {
	GLASS,
	STONE,
	WOOD,
	buildingBlock as block,
	color,
	define,
	dir,
	material,
	range,
	shape
} from './types.ts';

// Things on the ground: a bridge, a pool, a path, a fence and an animal pen, and what a car can be driven over, round and through.

/** Swaps x and z when it runs along z. */
const along = (d: 'x' | 'z', a: number, b: number): [number, number] =>
	d === 'x' ? [a, b] : [b, a];

export const bridge = define(
	'bridge',
	{
		length: range(4, 20, 8),
		width: range(2, 4, 3),
		dir: dir(),
		color: color(1),
		material: material(WOOD)
	},
	(p) => {
		const s = shape();
		const b = block(p.color, p.material);
		for (let i = 0; i < p.length; i++)
			for (let j = 0; j < p.width; j++) {
				const [x, z] = along(p.dir, i, j);
				s.put(x, 0, z, b);
				if (j === 0 || j === p.width - 1) s.put(x, 1, z, b); // the rails
			}
		return s.done();
	}
);

export const pool = define(
	'pool',
	{ w: range(4, 12, 6), d: range(3, 10, 4), color: color(6), material: material(GLASS) },
	(p) => {
		const s = shape();
		s.fill(0, 0, 0, p.w - 1, 0, p.d - 1, WATER);
		s.fill(0, 0, 0, p.w - 1, 0, p.d - 1, block(p.color, p.material), true);
		return s.done();
	}
);

export const path = define(
	'path',
	{
		length: range(3, 30, 8),
		width: range(1, 3, 2),
		dir: dir(),
		color: color(11),
		material: material(STONE)
	},
	(p) => {
		const s = shape();
		const [x, z] = along(p.dir, p.length - 1, p.width - 1);
		s.fill(0, 0, 0, x, 0, z, block(p.color, p.material));
		return s.done();
	}
);

/** A ring of low wall with posts and a gate in the front. */
function ring(s: ReturnType<typeof shape>, w: number, d: number, b: number) {
	s.fill(0, 0, 0, w - 1, 0, d - 1, b, true);
	for (let x = 0; x < w; x += 2) for (const z of [0, d - 1]) s.put(x, 1, z, b);
	for (let z = 0; z < d; z += 2) for (const x of [0, w - 1]) s.put(x, 1, z, b);
	const m = Math.floor(w / 2);
	for (const x of [m - 1, m]) for (const y of [0, 1]) s.clear(x, y, d - 1);
}

export const fenceRing = define(
	'fenceRing',
	{ w: range(4, 16, 8), d: range(4, 16, 8), color: color(10), material: material(WOOD) },
	(p) => {
		const s = shape();
		ring(s, p.w, p.d, block(p.color, p.material));
		return s.done();
	}
);

export const animalPen = define(
	'animalPen',
	{ w: range(5, 12, 7), d: range(5, 12, 6), color: color(1), material: material(WOOD) },
	(p) => {
		const s = shape();
		ring(s, p.w, p.d, block(p.color, p.material));
		s.object('coop', [1, 0, 1]);
		s.object('hay', [p.w - 2, 0, 1]);
		return s.done();
	}
);

export const ramp = define('ramp', { color: color(1) }, (p) => {
	const s = shape();
	s.object('ramp', [0, 0, 0], [p.color, 2]);
	return s.done();
});

const GAP = 4; // blocks from one cone to the next: room for a car
export const cones = define('cones', { count: range(3, 6, 4), color: color(1) }, (p) => {
	const s = shape();
	for (let i = 0; i < p.count; i++) s.object('cone', [i * GAP, 0, 0], [p.color]);
	return s.done();
});

export const puddle = define('puddle', {}, () => {
	const s = shape();
	s.object('puddle', [0, 0, 0]);
	return s.done();
});
