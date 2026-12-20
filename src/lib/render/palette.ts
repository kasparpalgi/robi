// Soft pastel colours for the island (doc/plan/03-architecture.md › Look).
export const palette = {
	grass: [0x8fd18b, 0x98d894, 0x86c982],
	sand: [0xf2e2b0, 0xeedaa2],
	dirt: [0xc9a27e, 0xc09872],
	rock: [0xbab8b3, 0xb0aea9],
	// The 12 building colours, in the order of the colour index (world.ts COLORS).
	blocks: [
		0xff8a8a, 0xffb870, 0xffdf6b, 0xc5e384, 0x8fd18b, 0x6fd0c8, 0x7cc3e6, 0x8fa8f0, 0xb39ddb,
		0xf0a6dc, 0xf5f0e6, 0x6b6b78
	],
	other: [0xdedad2], // a block with no colour of its own yet
	water: 0x7cc3e6,
	lake: 0x86cdee,
	trunk: 0xa47551,
	leaves: [0x6dbb6a, 0x7cc576, 0x62b066],
	avatar: [0xff9fb3, 0xffb870, 0xffdf6b, 0x8fd18b, 0x6fd0c8, 0x7cc3e6, 0xb39ddb, 0xf0a6dc], // the 8 avatar colours
	skyTop: 0x6fb2ea,
	skyHorizon: 0xd8eefc,
	sun: 0xfff2d9,
	hemiSky: 0xd6ecff,
	hemiGround: 0xb7d8a0
} as const;
