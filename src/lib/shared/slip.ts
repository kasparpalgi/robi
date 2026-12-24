import { LETTERS, alike, isLearnt, shuffle, type Learning, type Question } from './learning.ts';
import { ASKED, WORDS } from './writing.ts';

// Teaching the robots (doc/plan/09-reading.md, step 4): Piilu has got one letter of a word wrong. It says "M"
// and shows an N, and the child finds the right one. Only with letters the child has learnt.

export interface Slip {
	word: string;
	at: number; // the place of the wrong letter
	wrong: string; // what Piilu wrote there
}

const LOOKALIKE = ['MN', 'PR']; // the mistakes a reader makes, if both are learnt

/** A word with a mistake in it, or null while fewer than three letters that fit are learnt. */
export function pickSlip(
	all: Learning,
	{ last = '', locked = [] as string[], random = Math.random } = {}
): (Question & { slip: Slip }) | null {
	const learnt = shuffle(
		LETTERS.filter((l) => isLearnt(all, l)),
		random
	);
	const words = shuffle(
		ASKED.filter((w) => w !== last && !locked.includes(WORDS[w].def ?? '')),
		random
	);
	for (const word of words)
		for (const letter of learnt.filter((l) => word.includes(l))) {
			const twin = LOOKALIKE.find((g) => g.includes(letter))?.replace(letter, '');
			const others = learnt.filter((l) => l !== letter && !alike(l, letter));
			const wrong = twin && learnt.includes(twin) ? twin : others[0];
			const third = others.find((l) => l !== wrong && !alike(l, wrong));
			if (!third) continue;
			const options = shuffle([letter, wrong, third], random);
			return { letter, options, slip: { word, at: word.indexOf(letter), wrong } };
		}
	return null;
}
