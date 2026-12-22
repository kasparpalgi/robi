import { HEX, box, boxes, cone, cylinder, def, pyramid, sphere } from './build.ts';

const SPOTS = [0.5, 1.5].flatMap((x) => [0.5, 1.5].map((z) => [x, z] as const));

export const farm = [
	def({
		id: 'fence',
		nameEt: 'Aed',
		category: 'talu',
		footprint: [2, 1, 1],
		colors: [10],
		tap: 'toggle', // the gate swings open
		boxes: boxes([0, 0, 0.3, 1, 1, 0.7]),
		shut: boxes([1, 0, 0.3, 2, 1, 0.7]),
		parts: [
			box([0.08, 0.5, 0.5], [0.16, 1, 0.16], HEX.wood),
			box([1.0, 0.5, 0.5], [0.16, 1, 0.16], HEX.wood),
			box([1.92, 0.5, 0.5], [0.16, 1, 0.16], HEX.wood),
			box([0.54, 0.36, 0.5], [0.9, 0.1, 0.08], 0),
			box([0.54, 0.72, 0.5], [0.9, 0.1, 0.08], 0),
			box([1.46, 0.36, 0.5], [0.9, 0.1, 0.08], 0, { when: 'off' }),
			box([1.46, 0.72, 0.5], [0.9, 0.1, 0.08], 0, { when: 'off' }),
			box([1.92, 0.36, 0.9], [0.08, 0.1, 0.8], 0, { when: 'on' }),
			box([1.92, 0.72, 0.9], [0.08, 0.1, 0.8], 0, { when: 'on' })
		]
	}),
	def({
		id: 'carrots',
		nameEt: 'Porgandipeenar',
		category: 'talu',
		footprint: [2, 1, 2],
		colors: [1],
		tap: 'grow', // plant → water → harvest
		boxes: boxes([0, 0, 0, 2, 0.4, 2]),
		parts: [
			box([1, 0.15, 1], [1.8, 0.3, 1.8], HEX.soil),
			box([1, 0.2, 0.06], [2, 0.4, 0.12], 0),
			box([1, 0.2, 1.94], [2, 0.4, 0.12], 0),
			box([0.06, 0.2, 1], [0.12, 0.4, 1.7], 0),
			box([1.94, 0.2, 1], [0.12, 0.4, 1.7], 0),
			// A big carrot in the middle says what grows here, also while the bed is bare.
			cone([1, 0.48, 1], [0.7, 0.68, 0.7], HEX.carrot, { rot: [Math.PI, 0, 0], glow: true }),
			cone([0.9, 0.91, 1], [0.26, 0.18, 0.26], HEX.leaf, { glow: true }),
			cone([1.12, 0.9, 1.05], [0.24, 0.16, 0.24], HEX.leaf, { glow: true }),
			...SPOTS.flatMap(([x, z]) => [
				cone([x, 0.42, z], [0.16, 0.24, 0.16], HEX.leaf, { when: 1 }),
				cone([x, 0.58, z], [0.3, 0.44, 0.3], HEX.leaf, { when: 2 }),
				sphere([x, 0.36, z], [0.28, 0.2, 0.28], HEX.carrot, { when: 3 })
			])
		]
	}),
	def({
		id: 'coop',
		nameEt: 'Kanakuut',
		category: 'talu',
		footprint: [2, 2, 2],
		colors: [0, 9],
		tap: 'toggle', // a chicken pops out
		boxes: boxes([0, 0, 0, 2, 2, 1]),
		parts: [
			box([1, 0.6, 0.5], [1.8, 1.2, 0.9], 0),
			pyramid([1, 1.55, 0.5], [2.2, 0.8, 1.2], 1),
			box([0.5, 0.4, 0.96], [0.5, 0.7, 0.1], HEX.darkWood),
			sphere([1.5, 0.22, 1.3], [0.42, 0.36, 0.5], HEX.white, { when: 'on' }),
			sphere([1.5, 0.5, 1.45], [0.24, 0.24, 0.24], HEX.white, { when: 'on' }),
			cone([1.5, 0.52, 1.62], [0.1, 0.12, 0.1], HEX.carrot, {
				rot: [Math.PI / 2, 0, 0],
				when: 'on'
			}),
			box([1.5, 0.7, 1.45], [0.06, 0.1, 0.12], HEX.red, { when: 'on' })
		]
	}),
	def({
		id: 'hay',
		nameEt: 'Heinakuhi',
		category: 'talu',
		footprint: [1, 1, 1],
		colors: [2],
		tap: 'roll',
		parts: [
			cylinder([0.5, 0.45, 0.5], [0.9, 0.9, 0.9], 0, { rot: [0, 0, Math.PI / 2] }),
			cylinder([0.25, 0.45, 0.5], [0.94, 0.08, 0.94], HEX.wood, { rot: [0, 0, Math.PI / 2] }),
			cylinder([0.75, 0.45, 0.5], [0.94, 0.08, 0.94], HEX.wood, { rot: [0, 0, Math.PI / 2] })
		]
	}),
	def({
		id: 'well',
		nameEt: 'Kaev',
		category: 'talu',
		footprint: [1, 2, 1],
		colors: [0],
		tap: 'splash',
		burst: [0x7cc3e6],
		boxes: boxes([0, 0, 0, 1, 1, 1]),
		parts: [
			cylinder([0.5, 0.4, 0.5], [0.95, 0.8, 0.95], HEX.stone),
			cylinder([0.5, 0.76, 0.5], [0.7, 0.06, 0.7], HEX.water),
			box([0.14, 1.2, 0.5], [0.1, 0.9, 0.1], HEX.wood),
			box([0.86, 1.2, 0.5], [0.1, 0.9, 0.1], HEX.wood),
			pyramid([0.5, 1.7, 0.5], [1.2, 0.5, 1.2], 0)
		]
	})
];
