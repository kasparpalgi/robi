import { HEX, box, boxes, cylinder, def, sphere } from './build.ts';

// Things that belong to the island: not in the picture catalogue, and not the child's to move.

export const island = [
	def({
		id: 'station',
		nameEt: 'Laadimisjaam',
		category: 'loodus',
		hidden: true,
		footprint: [3, 2, 2],
		colors: [],
		tap: 'bounce',
		boxes: boxes([0, 0, 0, 3, 2, 0.6]), // the wall. The robots stand on the pads in front of it
		parts: [
			box([1.5, 0.9, 0.3], [2.9, 1.8, 0.4], HEX.white),
			box([1.5, 1.85, 0.35], [3, 0.2, 0.6], 0x7cc3e6),
			...[0.5, 1.5, 2.5].flatMap((x, i) => [
				cylinder([x, 0.04, 1.4], [0.9, 0.08, 0.9], HEX.dark),
				cylinder([x, 0.06, 1.4], [0.7, 0.08, 0.7], [0xffdf6b, 0x8fd18b, 0x7cc3e6][i], {
					glow: true
				}),
				box([x, 1.1, 0.52], [0.3, 0.5, 0.06], HEX.dark),
				box([x, 1.05, 0.56], [0.2, 0.32, 0.06], [0xffdf6b, 0x8fd18b, 0x7cc3e6][i], { glow: true })
			])
		]
	}),
	def({
		id: 'chest',
		nameEt: 'Aardekirst',
		category: 'loodus',
		hidden: true,
		footprint: [1, 1, 1],
		colors: [],
		tap: 'open',
		burst: [0xffd966, 0xff8a8a, 0x7cc3e6, 0xb39ddb],
		parts: [
			box([0.5, 0.25, 0.5], [0.9, 0.5, 0.66], HEX.wood),
			...[0.12, 0.88].map((x) => box([x, 0.26, 0.5], [0.1, 0.52, 0.7], HEX.gold)),
			box([0.5, 0.62, 0.5], [0.94, 0.26, 0.7], HEX.darkWood, { when: 'off' }),
			box([0.5, 0.52, 0.86], [0.18, 0.2, 0.06], HEX.gold, { when: 'off' }),
			box([0.5, 0.72, 0.14], [0.94, 0.5, 0.16], HEX.darkWood, { when: 'on' }),
			sphere([0.5, 0.48, 0.5], [0.7, 0.24, 0.5], HEX.gold, { when: 'on', glow: true })
		]
	})
];
