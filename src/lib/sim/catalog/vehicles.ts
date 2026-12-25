import { ALL_SIZES, HEX, box, boxes, cone, cylinder, def, sphere, wedge } from './build.ts';

const SIDE: [number, number, number] = [0, 0, Math.PI / 2]; // a cylinder turned to lie across the x axis

export const vehicles = [
	def({
		id: 'car',
		nameEt: 'Auto',
		category: 'sõidukid',
		footprint: [1, 1, 2],
		colors: [0, 6],
		tap: 'drive',
		seats: [
			[0.71, 0.45, 0.85],
			[0.29, 0.45, 0.85]
		],
		parts: [
			box([0.5, 0.42, 1], [0.9, 0.4, 1.8], 0),
			box([0.5, 0.78, 0.9], [0.8, 0.34, 0.9], 1),
			...[0.1, 0.9].flatMap((x) =>
				[0.45, 1.55].map((z) => cylinder([x, 0.2, z], [0.4, 0.12, 0.4], HEX.dark, { rot: SIDE }))
			),
			sphere([0.25, 0.45, 1.9], [0.16, 0.16, 0.1], HEX.gold),
			sphere([0.75, 0.45, 1.9], [0.16, 0.16, 0.1], HEX.gold)
		]
	}),
	def({
		id: 'boat',
		nameEt: 'Paat',
		category: 'sõidukid',
		footprint: [1, 2, 2],
		colors: [7, 10],
		tap: 'float',
		floats: true,
		seats: [
			[0.5, 0.35, 0.4],
			[0.5, 0.35, 1.4]
		],
		parts: [
			box([0.5, 0.32, 0.9], [0.9, 0.5, 1.5], 0),
			wedge([0.5, 0.32, 1.8], [0.9, 0.5, 0.5], 0, { rot: [0, Math.PI, 0] }),
			cylinder([0.5, 1.15, 0.8], [0.08, 1.6, 0.08], HEX.wood),
			wedge([0.5, 1.25, 1.2], [0.08, 1.4, 0.9], 1)
		]
	}),
	def({
		id: 'balloon',
		nameEt: 'Õhupall',
		category: 'sõidukid',
		footprint: [2, 4, 2],
		colors: [0, 2],
		sizes: ALL_SIZES,
		tap: 'rise',
		parts: [
			box([1, 0.3, 1], [0.7, 0.5, 0.7], HEX.wood),
			...[0.7, 1.3].flatMap((x) =>
				[0.7, 1.3].map((z) => box([x, 1.05, z], [0.04, 1.0, 0.04], HEX.dark))
			),
			sphere([1, 2.7, 1], [1.8, 2.1, 1.8], 0),
			sphere([1, 2.7, 1], [1.84, 0.5, 1.84], 1)
		]
	}),
	def({
		id: 'rocket',
		nameEt: 'Rakett',
		category: 'sõidukid',
		footprint: [1, 4, 1],
		colors: [10, 0],
		sizes: ALL_SIZES,
		tap: 'launch',
		burst: [0xff8a8a, 0xffdf6b, 0x8fd18b, 0x7cc3e6, 0xb39ddb],
		parts: [
			cylinder([0.5, 1.6, 0.5], [0.7, 2.4, 0.7], 0),
			cone([0.5, 3.2, 0.5], [0.7, 0.9, 0.7], 1),
			sphere([0.5, 2.2, 0.84], [0.3, 0.3, 0.12], HEX.glass),
			box([0.06, 0.55, 0.5], [0.1, 0.8, 0.5], 1),
			box([0.94, 0.55, 0.5], [0.1, 0.8, 0.5], 1),
			box([0.5, 0.55, 0.06], [0.5, 0.8, 0.1], 1),
			box([0.5, 0.55, 0.94], [0.5, 0.8, 0.1], 1)
		]
	}),
	def({
		id: 'train',
		nameEt: 'Rongivagun',
		category: 'sõidukid',
		footprint: [1, 1, 2],
		colors: [1, 9],
		tap: 'drive',
		parts: [
			box([0.5, 0.55, 1], [0.9, 0.7, 1.9], 0),
			box([0.5, 0.95, 1], [0.96, 0.1, 2], 1),
			box([0.96, 0.62, 1], [0.04, 0.3, 0.8], HEX.glass),
			box([0.04, 0.62, 1], [0.04, 0.3, 0.8], HEX.glass),
			...[0.1, 0.9].flatMap((x) =>
				[0.5, 1.5].map((z) => cylinder([x, 0.16, z], [0.32, 0.1, 0.32], HEX.dark, { rot: SIDE }))
			),
			box([0.5, 0.08, 1], [0.1, 0.06, 2], HEX.dark)
		]
	}),
	// To drive over, round and through (sim/drive/tricks.ts):
	def({
		id: 'ramp',
		nameEt: 'Ramp',
		category: 'sõidukid',
		footprint: [2, 1, 2],
		colors: [1, 2],
		tap: 'bounce',
		parts: [
			wedge([1, 0.5, 1], [2, 1, 2], 0),
			...[0.45, 1, 1.55].map((z) =>
				box([1, 1 - z / 2, z], [1.6, 0.05, 0.2], 1, { rot: [0.4636, 0, 0] })
			)
		]
	}),
	def({
		id: 'cone',
		nameEt: 'Koonus',
		category: 'sõidukid',
		footprint: [1, 1, 1],
		colors: [1],
		tap: 'shake',
		boxes: boxes([0.2, 0, 0.2, 0.8, 1, 0.8]),
		parts: [
			box([0.5, 0.04, 0.5], [0.7, 0.08, 0.7], 0, { when: 'off' }),
			cone([0.5, 0.5, 0.5], [0.5, 0.9, 0.5], 0, { when: 'off' }),
			cylinder([0.5, 0.42, 0.5], [0.36, 0.16, 0.36], HEX.white, { when: 'off' }),
			box([0.12, 0.35, 0.5], [0.08, 0.7, 0.7], 0, { when: 'on' }),
			cone([0.57, 0.27, 0.5], [0.5, 0.9, 0.5], 0, { when: 'on', rot: [0, 0, -Math.PI / 2] }),
			cylinder([0.5, 0.27, 0.5], [0.36, 0.16, 0.36], HEX.white, { when: 'on', rot: SIDE })
		]
	}),
	def({
		id: 'puddle',
		nameEt: 'Lomp',
		category: 'sõidukid',
		footprint: [2, 1, 2],
		colors: [],
		tap: 'splash',
		boxes: [], // one can walk and drive through it
		parts: [
			cylinder([0.95, 0.03, 1], [1.8, 0.06, 1.6], HEX.water),
			cylinder([1.4, 0.035, 0.6], [1, 0.07, 0.9], HEX.water),
			cylinder([0.9, 0.05, 1.1], [0.7, 0.05, 0.5], HEX.glass)
		]
	})
];
