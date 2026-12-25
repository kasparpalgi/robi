// The hats that stars open, for everybody on the island. A hat is its place in this list, and 0 is no hat.

export const HATS = [
	{ id: 'none', stars: 0 },
	{ id: 'party', stars: 5 },
	{ id: 'propeller', stars: 12 },
	{ id: 'pirate', stars: 24 },
	{ id: 'chef', stars: 38 },
	{ id: 'wizard', stars: 54 },
	{ id: 'king', stars: 72 }
] as const;

/** Is this hat open with so many stars? */
export const opened = (hat: number, stars: number) =>
	HATS[hat] !== undefined && stars >= HATS[hat].stars;
