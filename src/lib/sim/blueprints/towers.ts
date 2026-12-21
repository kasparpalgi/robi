import { STONE, buildingBlock as block, color, define, material, range, shape } from './types.ts';

// Tall things: a tower, and a tower with steps up one side and a slide down the other.

export const tower = define(
	'tower',
	{ w: range(3, 7, 3), height: range(4, 20, 8), color: color(7), material: material(STONE) },
	(p) => {
		const s = shape();
		const b = block(p.color, p.material);
		const [n, h] = [p.w - 1, p.height];
		s.fill(0, 0, 0, n, h - 1, n, b, true);
		s.fill(1, h - 1, 1, n - 1, h - 1, n - 1, b); // a floor on top
		for (let i = 0; i <= n; i += 2)
			for (const [x, z] of [
				[i, 0],
				[i, n],
				[0, i],
				[n, i]
			])
				s.put(x, h, z, b);
		const m = Math.floor(p.w / 2);
		s.clear(m, 0, n);
		s.clear(m, 1, n);
		return s.done();
	}
);

export const slideTower = define(
	'slideTower',
	{ height: range(3, 8, 4), color: color(5), material: material(STONE) },
	(p) => {
		const s = shape();
		const b = block(p.color, p.material);
		const h = p.height;
		for (let i = 0; i < h; i++) s.fill(i, 0, 1, i, i, 1, b); // steps up from the west
		s.fill(h, 0, 0, h + 2, h - 1, 2, b);
		s.object('slide', [h + 3, 0, 0], [p.color]);
		return s.done();
	}
);
