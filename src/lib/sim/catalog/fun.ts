import { ALL_SIZES, HEX, box, boxes, cylinder, def, sphere } from './build.ts';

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
	})
];
