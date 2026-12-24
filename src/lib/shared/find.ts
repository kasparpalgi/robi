import { catalog, type ObjectDef } from '#lib/sim/catalog/index.ts';
import { TREASURES } from '#lib/sim/treasure.ts';
import { LETTERS, shuffle } from './learning.ts';

// "Loe ja leia" (doc/plan/10-together.md): one reads a word, and the other finds the thing among a few. Which words, and
// among which things. Pure functions: the server deals them out (server/find.ts).

export const ROUND = 6; // words: the two take turns, so each reads half of them
const SHORT = 6; // letters at most for a child. A grown-up's words are longer than this
const FEWEST = 3; // things to choose from in the beginning. Two more at the end

/** The letters that somebody can read. Null: a grown-up, who reads everything. */
export type Reads = string | null;
export const ALL_LETTERS = LETTERS.join('');

export const wordOf = (def: ObjectDef) => def.nameEt.toUpperCase();
/** What may be put on the island: nothing that is still a surprise in a chest. */
const THINGS = Object.values(catalog).filter((d) => !d.hidden && !TREASURES.includes(d.id));

const readable = (reads: Reads) =>
	THINGS.filter((d) => {
		const word = wordOf(d);
		if (reads === null) return word.length > SHORT;
		return word.length <= SHORT && [...word].every((l) => reads.includes(l));
	});
/** Are there words enough for this reader's half of a round? */
export const canPlay = (reads: Reads) => readable(reads).length >= ROUND / 2;

export interface Task {
	word: string;
	def: string; // the thing it is
	things: string[]; // to choose from, that one among them
}

/** The words of a round, the first one's and the second one's by turns. Null: somebody knows too few letters yet. */
export function dealWords(readers: [Reads, Reads], random = Math.random): Task[] | null {
	if (!readers.every(canPlay)) return null;
	const piles = readers.map((reads) => shuffle(readable(reads), random));
	const right: ObjectDef[] = [];
	for (let n = 0; n < ROUND; n++) right.push(piles[n % 2].find((d) => !right.includes(d))!);
	return right.map((d, n) => {
		// The first letter is the help, so no other thing begins with it.
		const others = THINGS.filter((o) => wordOf(o)[0] !== wordOf(d)[0]);
		const count = FEWEST + Math.floor(n / 2);
		const things = [d, ...shuffle(others, random).slice(0, count - 1)].map((o) => o.id);
		return { word: wordOf(d), def: d.id, things: shuffle(things, random) };
	});
}
