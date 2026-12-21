import {
	CANDY,
	STONE,
	WOOD,
	buildingBlock as block,
	color,
	define,
	material,
	range,
	shape,
	size
} from './types.ts';

// Things to live and play in: a house, a treehouse and a castle.

export const house = define(
	'house',
	{
		w: range(4, 10, 6),
		d: range(4, 10, 6),
		floors: range(1, 3, 1),
		color: color(10),
		roof: color(0),
		material: material(WOOD)
	},
	(p) => {
		const s = shape();
		const wall = block(p.color, p.material);
		const [w, d, top] = [p.w - 1, p.d - 1, p.floors * 3];
		s.fill(0, 0, 0, w, top - 1, d, wall, true);
		for (let f = 1; f < p.floors; f++) s.fill(1, f * 3, 1, w - 1, f * 3, d - 1, wall); // the floors between
		// A stepped roof, one ring smaller each row.
		for (let k = 0; k * 2 <= Math.min(w, d); k++)
			s.fill(k, top + k, k, w - k, top + k, d - k, block(p.roof, WOOD));
		const [mx, mz] = [Math.floor(p.w / 2), Math.floor(p.d / 2)];
		s.clear(mx, 0, d);
		s.clear(mx, 1, d);
		s.object('door', [mx, 0, d]);
		for (let f = 0; f < p.floors; f++)
			for (const x of [0, w]) {
				s.clear(x, f * 3 + 1, mz);
				s.object('window', [x, f * 3 + 1, mz]);
			}
		return s.done();
	}
);

export const treehouse = define(
	'treehouse',
	{ size: size(), color: color(1), leaves: color(4) },
	(p) => {
		const s = shape();
		const h = { S: 3, M: 4, L: 5 }[p.size]; // the platform's height
		const n = h * 2 - 1; // and its width
		const c = Math.floor(n / 2);
		s.fill(c, 0, c, c, h - 1, c, block(1, WOOD)); // the trunk
		s.fill(0, h, 0, n - 1, h, n - 1, block(p.color, WOOD));
		s.fill(1, h + 1, 1, n - 2, h + 2, n - 2, block(p.color, WOOD), true);
		s.clear(c, h + 1, n - 2);
		s.clear(c, h + 2, n - 2);
		s.fill(0, h + 3, 0, n - 1, h + 3, n - 1, block(p.leaves, CANDY)); // a roof of leaves
		s.fill(1, h + 4, 1, n - 2, h + 4, n - 2, block(p.leaves, CANDY));
		for (let i = 0; i < h; i++) s.fill(c, 0, n + h - 1 - i, c, i, n + h - 1 - i, block(1, WOOD)); // steps up
		return s.done();
	}
);

export const castle = define(
	'castle',
	{ size: range(9, 15, 11), wall: range(3, 6, 4), color: color(11), material: material(STONE) },
	(p) => {
		const s = shape();
		const b = block(p.color, p.material);
		const [n, h] = [p.size - 1, p.wall];
		s.fill(0, 0, 0, n, h - 1, n, b, true);
		for (let i = 0; i <= n; i += 2)
			for (const [x, z] of [
				[i, 0],
				[i, n],
				[0, i],
				[n, i]
			])
				s.put(x, h, z, b);
		for (const [x, z] of [
			[0, 0],
			[n - 2, 0],
			[0, n - 2],
			[n - 2, n - 2]
		]) {
			s.fill(x, 0, z, x + 2, h + 1, z + 2, b); // a tower in each corner
			for (const [dx, dz] of [
				[0, 0],
				[2, 0],
				[0, 2],
				[2, 2]
			])
				s.put(x + dx, h + 2, z + dz, b);
		}
		const m = Math.floor(n / 2);
		for (let y = 0; y < 2; y++) for (const x of [m, m + 1]) s.clear(x, y, n); // the gate
		s.object('flag', [1, h + 2, 1], [0]);
		return s.done();
	}
);
