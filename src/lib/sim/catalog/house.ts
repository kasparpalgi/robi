import { HEX, box, boxes, cylinder, def, sphere } from './build.ts';

export const house = [
	def({
		id: 'door',
		nameEt: 'Uks',
		category: 'maja',
		footprint: [1, 2, 1],
		colors: [1],
		tap: 'toggle',
		boxes: boxes([0, 0, 0.3, 0.14, 2, 0.7], [0.86, 0, 0.3, 1, 2, 0.7], [0, 1.86, 0.3, 1, 2, 0.7]),
		shut: boxes([0.14, 0, 0.4, 0.86, 1.86, 0.6]),
		parts: [
			box([0.07, 1, 0.5], [0.14, 2, 0.2], HEX.wood),
			box([0.93, 1, 0.5], [0.14, 2, 0.2], HEX.wood),
			box([0.5, 1.93, 0.5], [1, 0.14, 0.2], HEX.wood),
			box([0.5, 0.93, 0.5], [0.72, 1.86, 0.1], 0, { when: 'off' }),
			sphere([0.72, 0.95, 0.58], [0.1, 0.1, 0.1], HEX.gold, { when: 'off' }),
			box([0.14, 0.93, 0.86], [0.08, 1.86, 0.72], 0, { when: 'on' }),
			sphere([0.14, 0.95, 1.1], [0.1, 0.1, 0.1], HEX.gold, { when: 'on' })
		]
	}),
	def({
		id: 'window',
		nameEt: 'Aken',
		category: 'maja',
		footprint: [1, 1, 1],
		colors: [10, 2],
		tap: 'toggle', // the light goes on
		boxes: boxes([0, 0, 0.3, 1, 1, 0.7]),
		parts: [
			box([0.5, 0.06, 0.5], [1, 0.12, 0.2], 0),
			box([0.5, 0.94, 0.5], [1, 0.12, 0.2], 0),
			box([0.06, 0.5, 0.5], [0.12, 1, 0.2], 0),
			box([0.94, 0.5, 0.5], [0.12, 1, 0.2], 0),
			box([0.5, 0.5, 0.5], [0.76, 0.76, 0.05], HEX.glass, { when: 'off' }),
			box([0.5, 0.5, 0.5], [0.76, 0.76, 0.05], 1, { when: 'on', glow: true }),
			box([0.5, 0.5, 0.52], [0.05, 0.76, 0.08], 0),
			box([0.5, 0.5, 0.52], [0.76, 0.05, 0.08], 0)
		]
	}),
	def({
		id: 'stairs',
		nameEt: 'Trepp',
		category: 'maja',
		footprint: [2, 2, 2],
		colors: [11],
		tap: 'bounce',
		boxes: boxes([0, 0, 0, 2, 1, 1], [0, 0, 1, 2, 2, 2]),
		parts: [box([1, 0.5, 0.5], [2, 1, 1], 0), box([1, 1, 1.5], [2, 2, 1], 0)]
	}),
	def({
		id: 'lamp',
		nameEt: 'Lamp',
		category: 'maja',
		footprint: [1, 2, 1],
		colors: [2],
		tap: 'toggle',
		boxes: boxes([0.3, 0, 0.3, 0.7, 2, 0.7]),
		parts: [
			cylinder([0.5, 0.06, 0.5], [0.5, 0.12, 0.5], HEX.dark),
			cylinder([0.5, 0.9, 0.5], [0.1, 1.8, 0.1], HEX.dark),
			sphere([0.5, 1.7, 0.5], [0.55, 0.55, 0.55], 0, { when: 'off' }),
			sphere([0.5, 1.7, 0.5], [0.6, 0.6, 0.6], 0, { when: 'on', glow: true })
		]
	}),
	def({
		id: 'bed',
		nameEt: 'Voodi',
		category: 'maja',
		footprint: [1, 1, 2],
		colors: [9, 6],
		tap: 'nap',
		seat: [0.5, 0.75, 1.1],
		parts: [
			box([0.5, 0.22, 1], [0.96, 0.3, 1.96], HEX.wood),
			box([0.5, 0.45, 1], [0.86, 0.2, 1.8], 0),
			box([0.5, 0.62, 0.32], [0.6, 0.16, 0.4], HEX.white),
			box([0.5, 0.58, 1.35], [0.9, 0.16, 1.1], 1)
		]
	})
];
