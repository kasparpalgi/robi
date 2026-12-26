import { HEX, box, boxes, cylinder, def, pyramid, sphere } from './build.ts';

// Not in the picture catalogue. What belongs to the island is not the child's to move either, until its
// state is `on`: a chest that is open, and a letter block, which always is (sim/letters.ts).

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
	}),
	def({
		id: 'letter',
		nameEt: 'Täht',
		category: 'lõbus',
		hidden: true,
		footprint: [1, 1, 1],
		colors: [2],
		tap: 'bounce',
		parts: [box([0.5, 0.5, 0.5], [0.96, 0.96, 0.96], 0, { letter: true })]
	}),
	// To the second island and back (sim/voyage/). One can walk about on its deck.
	def({
		id: 'ship',
		nameEt: 'Laev',
		category: 'sõidukid',
		hidden: true,
		footprint: [3, 4, 6],
		colors: [0, 2],
		tap: 'splash',
		burst: [0xffffff, 0xd8eefc],
		boxes: boxes([0, 0, 0, 3, 1, 6]),
		parts: [
			box([1.5, 0.48, 2.6], [2.7, 0.9, 4.3], 0),
			pyramid([1.5, 0.6, 5.35], [2.7, 1.2, 0.9], 0, { rot: [Math.PI / 2, 0, 0] }), // the bow
			box([1.5, 0.8, 2.6], [2.78, 0.14, 4.38], HEX.white),
			box([1.5, 0.97, 2.6], [2.5, 0.06, 4.3], HEX.wood),
			...[0.2, 2.8].flatMap((x) => [
				box([x, 1.24, 3.2], [0.08, 0.08, 3.1], HEX.white),
				...[1.7, 3.2, 4.7].map((z) => box([x, 1.12, z], [0.08, 0.24, 0.08], HEX.white))
			]),
			// The cabin at the stern, with the funnel and the flag.
			box([1.5, 1.45, 0.9], [2.1, 1, 0.9], HEX.white),
			box([1.5, 1.99, 0.9], [2.3, 0.12, 1.1], 0),
			...[0.9, 2.1].map((x) => box([x, 1.55, 0.9], [0.45, 0.4, 0.96], HEX.water)),
			cylinder([1, 2.45, 0.9], [0.5, 0.8, 0.5], 0),
			cylinder([1, 2.7, 0.9], [0.54, 0.2, 0.54], HEX.white),
			cylinder([2.2, 2.95, 0.9], [0.08, 1.8, 0.08], HEX.wood),
			box([2.2, 3.55, 0.5], [0.05, 0.5, 0.75], 1)
		]
	}),
	// At the top of the mountain there (sim/voyage/sled.ts). It is drawn under whoever rides on it, too.
	def({
		id: 'sled',
		nameEt: 'Kelk',
		category: 'sõidukid',
		hidden: true,
		footprint: [1, 1, 2],
		colors: [0, 2],
		tap: 'bounce',
		boxes: boxes([0.15, 0, 0, 0.85, 0.35, 2]),
		parts: [
			...[0.2, 0.8].flatMap((x) => [
				box([x, 0.05, 0.9], [0.08, 0.08, 1.7], HEX.dark),
				box([x, 0.16, 1.82], [0.08, 0.08, 0.36], HEX.dark, { rot: [-0.7, 0, 0] }), // bent up in front
				...[0.4, 1.3].map((z) => box([x, 0.17, z], [0.07, 0.2, 0.1], HEX.darkWood))
			]),
			box([0.5, 0.29, 0.85], [0.8, 0.07, 1.6], 0),
			...[0.3, 0.7].map((x) => box([x, 0.335, 0.85], [0.1, 0.02, 1.6], 1))
		]
	})
];
