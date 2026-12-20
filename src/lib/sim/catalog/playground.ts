import { HEX, box, boxes, cone, cylinder, def, wedge } from './build.ts';

const SEATS = [0, 1, 2, 3].map((i) => {
	const a = (i * Math.PI) / 2;
	return [1.5 + Math.cos(a), 1.5 + Math.sin(a)] as const;
});

export const playground = [
	def({
		id: 'slide',
		nameEt: 'Liumägi',
		category: 'mänguväljak',
		footprint: [1, 2, 3],
		colors: [0, 6],
		tap: 'slideAvatar',
		boxes: boxes([0, 0, 0, 1, 2, 1], [0, 0, 1, 1, 1, 2]),
		seat: [0.5, 2, 0.5],
		exit: [0.5, 0, 3.3],
		parts: [
			box([0.5, 1.9, 0.5], [1, 0.2, 1], 1),
			...[0.1, 0.9].flatMap((x) =>
				[0.1, 0.9].map((z) => box([x, 0.95, z], [0.12, 1.9, 0.12], HEX.wood))
			),
			wedge([0.5, 1, 2], [0.8, 2, 2], 0),
			...[0.4, 0.9, 1.4].map((y) => box([0.5, y, 0.04], [0.8, 0.08, 0.06], HEX.wood))
		]
	}),
	def({
		id: 'swing',
		nameEt: 'Kiik',
		category: 'mänguväljak',
		footprint: [3, 3, 1],
		colors: [5, 1],
		tap: 'swingAvatar',
		boxes: boxes([0, 0, 0, 0.4, 3, 1], [2.6, 0, 0, 3, 3, 1]),
		seat: [1.5, 0.65, 0.5],
		parts: [
			box([0.2, 1.5, 0.5], [0.2, 3, 0.2], 0),
			box([2.8, 1.5, 0.5], [0.2, 3, 0.2], 0),
			box([1.5, 2.9, 0.5], [3, 0.2, 0.2], 0),
			box([1.1, 1.8, 0.5], [0.04, 2.3, 0.04], HEX.dark),
			box([1.9, 1.8, 0.5], [0.04, 2.3, 0.04], HEX.dark),
			box([1.5, 0.6, 0.5], [1, 0.1, 0.4], 1)
		]
	}),
	def({
		id: 'trampoline',
		nameEt: 'Batuut',
		category: 'mänguväljak',
		footprint: [2, 1, 2],
		colors: [7, 0],
		tap: 'trampoline',
		seat: [1, 1, 1],
		parts: [
			...[0.3, 1.7].flatMap((x) =>
				[0.3, 1.7].map((z) => cylinder([x, 0.3, z], [0.12, 0.6, 0.12], HEX.dark))
			),
			cylinder([1, 0.7, 1], [2, 0.14, 2], 1),
			cylinder([1, 0.78, 1], [1.7, 0.1, 1.7], 0)
		]
	}),
	def({
		id: 'carousel',
		nameEt: 'Karussell',
		category: 'mänguväljak',
		footprint: [3, 2, 3],
		colors: [9, 2],
		tap: 'spin',
		boxes: boxes([0, 0, 0, 3, 0.3, 3], [1.3, 0, 1.3, 1.7, 2, 1.7]),
		parts: [
			cylinder([1.5, 0.15, 1.5], [3, 0.3, 3], 0),
			cylinder([1.5, 1, 1.5], [0.2, 2, 0.2], HEX.white),
			cone([1.5, 1.7, 1.5], [3.2, 0.6, 3.2], 1),
			...SEATS.flatMap(([x, z], i) => [
				cylinder([x, 1.0, z], [0.06, 1.2, 0.06], HEX.white),
				box([x, 0.6, z], [0.5, 0.4, 0.5], [HEX.red, HEX.gold, HEX.water, HEX.leaf][i])
			])
		]
	}),
	def({
		id: 'sandbox',
		nameEt: 'Liivakast',
		category: 'mänguväljak',
		footprint: [2, 1, 2],
		colors: [2],
		tap: 'toggle', // a sandcastle appears
		boxes: boxes([0, 0, 0, 2, 0.5, 2]),
		parts: [
			box([1, 0.2, 1], [1.8, 0.3, 1.8], HEX.sand),
			box([1, 0.25, 0.06], [2, 0.5, 0.12], 0),
			box([1, 0.25, 1.94], [2, 0.5, 0.12], 0),
			box([0.06, 0.25, 1], [0.12, 0.5, 1.7], 0),
			box([1.94, 0.25, 1], [0.12, 0.5, 1.7], 0),
			box([1, 0.5, 1], [0.8, 0.4, 0.8], 0xe3cf94, { when: 'on' }),
			...[0.62, 1.38].flatMap((x) =>
				[0.62, 1.38].map((z) => cylinder([x, 0.55, z], [0.26, 0.6, 0.26], 0xe3cf94, { when: 'on' }))
			),
			cone([1, 0.82, 1], [0.3, 0.3, 0.3], HEX.red, { when: 'on' })
		]
	})
];
