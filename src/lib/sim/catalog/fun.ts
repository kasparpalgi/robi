import { ALL_SIZES, HEX, box, boxes, cone, cylinder, def, sphere } from './build.ts';

export const fun = [
	def({
		id: 'flag',
		nameEt: 'Lipp',
		category: 'lõbus',
		footprint: [1, 3, 1],
		colors: [0, 2],
		tap: 'wave',
		boxes: boxes([0.4, 0, 0.4, 0.6, 3, 0.6]),
		parts: [
			cylinder([0.2, 1.5, 0.5], [0.08, 3, 0.08], HEX.white),
			sphere([0.2, 2.92, 0.5], [0.16, 0.16, 0.16], HEX.gold),
			box([0.65, 2.55, 0.5], [0.9, 0.6, 0.04], 0),
			box([0.65, 2.55, 0.52], [0.9, 0.2, 0.04], 1)
		]
	}),
	def({
		id: 'pool',
		nameEt: 'Bassein',
		category: 'lõbus',
		footprint: [3, 1, 3],
		colors: [10],
		sizes: ALL_SIZES,
		tap: 'splash',
		burst: [0x7cc3e6, 0xd8eefc],
		boxes: boxes([0, 0, 0, 3, 0.6, 3]),
		parts: [
			box([1.5, 0.3, 0.12], [3, 0.6, 0.24], 0),
			box([1.5, 0.3, 2.88], [3, 0.6, 0.24], 0),
			box([0.12, 0.3, 1.5], [0.24, 0.6, 2.52], 0),
			box([2.88, 0.3, 1.5], [0.24, 0.6, 2.52], 0),
			box([1.5, 0.28, 1.5], [2.52, 0.5, 2.52], HEX.water)
		]
	}),
	// From the cave on the second island (sim/voyage/):
	def({
		id: 'snowman',
		nameEt: 'Lumememm',
		category: 'lõbus',
		footprint: [1, 2, 1],
		colors: [0, 7],
		sizes: ALL_SIZES,
		tap: 'wave',
		burst: [0xffffff, 0xd8eefc],
		parts: [
			sphere([0.5, 0.42, 0.5], [0.96, 0.84, 0.96], 0xffffff),
			sphere([0.5, 0.98, 0.5], [0.7, 0.66, 0.7], 0xffffff),
			sphere([0.5, 1.42, 0.5], [0.52, 0.5, 0.52], 0xffffff),
			cylinder([0.5, 1.22, 0.5], [0.58, 0.12, 0.58], 0),
			box([0.66, 1.04, 0.84], [0.14, 0.34, 0.06], 0, { rot: [-0.15, 0, 0] }),
			cylinder([0.5, 1.64, 0.5], [0.6, 0.05, 0.6], 1),
			cylinder([0.5, 1.8, 0.5], [0.38, 0.32, 0.38], 1),
			cone([0.5, 1.4, 0.84], [0.1, 0.3, 0.1], HEX.carrot, { rot: [Math.PI / 2, 0, 0] }),
			...[0.4, 0.6].map((x) => sphere([x, 1.5, 0.73], [0.07, 0.08, 0.05], HEX.dark)),
			...[0.86, 1.02].map((y) => sphere([0.5, y, 0.84], [0.08, 0.08, 0.05], HEX.dark)),
			...[-1, 1].map((s) =>
				cylinder([0.5 + s * 0.5, 1.08, 0.5], [0.05, 0.5, 0.05], HEX.darkWood, {
					rot: [0, 0, -s * 1.1]
				})
			)
		]
	})
];
