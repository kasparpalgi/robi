import { ALL_SIZES, HEX, cylinder, def, sphere } from './build.ts';

export const nature = [
	def({
		id: 'tree',
		nameEt: 'Puu',
		category: 'loodus',
		footprint: [1, 3, 1],
		colors: [4],
		sizes: ALL_SIZES,
		tap: 'shake',
		burst: [0xff5a5a],
		parts: [
			cylinder([0.5, 0.7, 0.5], [0.35, 1.4, 0.35], HEX.wood),
			sphere([0.5, 2.0, 0.5], [1.4, 1.3, 1.4], 0)
		]
	}),
	def({
		id: 'flower',
		nameEt: 'Lill',
		category: 'loodus',
		footprint: [1, 1, 1],
		colors: [9],
		sizes: ALL_SIZES,
		tap: 'toggle',
		parts: [
			cylinder([0.5, 0.35, 0.5], [0.08, 0.7, 0.08], HEX.leaf),
			sphere([0.5, 0.78, 0.5], [0.24, 0.34, 0.24], 0, { when: 'off' }),
			...[-1, 1].flatMap((s) => [
				sphere([0.5 + s * 0.22, 0.8, 0.5], [0.3, 0.12, 0.26], 0, { when: 'on' }),
				sphere([0.5, 0.8, 0.5 + s * 0.22], [0.26, 0.12, 0.3], 0, { when: 'on' })
			]),
			sphere([0.5, 0.82, 0.5], [0.18, 0.14, 0.18], HEX.gold, { when: 'on' })
		]
	}),
	def({
		id: 'bush',
		nameEt: 'Põõsas',
		category: 'loodus',
		footprint: [1, 1, 1],
		colors: [4],
		tap: 'shake',
		burst: [0x5aa9e6],
		parts: [
			sphere([0.5, 0.42, 0.5], [0.95, 0.8, 0.95], 0),
			sphere([0.3, 0.4, 0.34], [0.6, 0.6, 0.6], 0),
			sphere([0.7, 0.38, 0.66], [0.6, 0.55, 0.6], 0)
		]
	}),
	def({
		id: 'rock',
		nameEt: 'Kivi',
		category: 'loodus',
		footprint: [1, 1, 1],
		colors: [11],
		tap: 'roll',
		parts: [
			sphere([0.5, 0.36, 0.5], [0.95, 0.7, 0.8], 0),
			sphere([0.76, 0.22, 0.66], [0.5, 0.4, 0.5], 0)
		]
	}),
	def({
		id: 'mushroom',
		nameEt: 'Seen',
		category: 'loodus',
		footprint: [1, 1, 1],
		colors: [0],
		tap: 'bounce',
		parts: [
			cylinder([0.5, 0.3, 0.5], [0.3, 0.6, 0.3], HEX.white),
			sphere([0.5, 0.64, 0.5], [0.92, 0.5, 0.92], 0),
			sphere([0.35, 0.86, 0.42], [0.14, 0.06, 0.14], HEX.white),
			sphere([0.62, 0.84, 0.58], [0.16, 0.06, 0.16], HEX.white)
		]
	})
];
