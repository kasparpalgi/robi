import { canSpell, letterId, letters } from '#lib/i18n/letters.ts';

const LETTER_MS = 350; // the least a letter stays big, also without sound
const FLASH_MS = 120; // a letter the child has learnt, which is not said

/** Which letter is big now: its place in the word, or all of them. */
export type Lit = number | 'all' | null;
export interface Spelling {
	id: string; // the voice id of the word
	text: string;
	say: (id: string) => Promise<unknown>; // done when it has been said
	light: (lit: Lit) => void;
	live: () => boolean; // false once the mouse has left
	learnt: (letter: string) => boolean;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reads a word out: letter by letter, until the child has learnt them all, then whole. */
export function createSpeller(wait: (ms: number) => Promise<unknown> = pause) {
	return async function spell({ id, text, say, light, live, learnt }: Spelling) {
		const word = [...text.toUpperCase()];
		if (canSpell(text) && word.some((l) => letters[l] && !learnt(l))) {
			for (const [i, letter] of word.entries()) {
				if (!letters[letter]) continue; // a space
				if (!live()) return;
				light(i);
				if (learnt(letter)) await wait(FLASH_MS);
				else await Promise.all([say(letterId(letter)), wait(LETTER_MS)]);
			}
			if (!live()) return;
		}
		light('all');
		await say(id);
		if (live()) light(null);
	};
}
