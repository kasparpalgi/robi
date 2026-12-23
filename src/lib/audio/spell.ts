import { canSpell, letterId, letters } from '#lib/i18n/letters.ts';

const LETTER_MS = 350; // the least a letter stays big, also without sound
const TIMES = 3; // a word is spelled out this many times a session, and after that only read

/** Which letter is big now: its place in the word, or all of them. */
export type Lit = number | 'all' | null;
export interface Spelling {
	id: string; // the voice id of the word
	text: string;
	say: (id: string) => Promise<unknown>; // done when it has been said
	light: (lit: Lit) => void;
	live: () => boolean; // false once the mouse has left
}

/** Reads words out: letter by letter the first times, then whole. */
export function createSpeller(wait = (ms: number) => new Promise((r) => setTimeout(r, ms))) {
	const spelled = new Map<string, number>();
	return async function spell({ id, text, say, light, live }: Spelling) {
		const times = spelled.get(id) ?? 0;
		if (canSpell(text) && times < TIMES) {
			for (const [i, letter] of [...text.toUpperCase()].entries()) {
				if (!letters[letter]) continue; // a space
				if (!live()) return;
				light(i);
				await Promise.all([say(letterId(letter)), wait(LETTER_MS)]);
			}
			if (!live()) return;
			spelled.set(id, times + 1);
		}
		light('all');
		await say(id);
		if (live()) light(null);
	};
}
