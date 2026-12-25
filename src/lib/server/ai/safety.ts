import { STEMS, WORDS } from './blocklist.ts';

// Layers 1 and 4 of doc/plan/06-safety.md, with no AI: the input is tidied, contact details are cut
// out before anything is sent, and words from the blocklist stop the request or the answer.

export const MAX_INPUT = 300;
export const REMOVED = '[eemaldatud]';

// What looks like a way to reach the child: an e-mail, a link, a phone number, "ma elan …" (I live …).
const CONTACT = [
	/[\w.+-]+@[\w-]+(\.[\w-]+)+/gu,
	/\b(https?:\/\/|www\.)\S+/giu,
	/\+?\d[\d\s-]{5,}\d/gu,
	/\b(ma|mina|me|meie)\s+(elan|elame)\b[^.!?]*/giu,
	/\b(minu|mu)\s+(aadress|telefon|number)\b[^.!?]*/giu,
	/\b(i|we)\s+live\b[^.!?]*/giu
];

// A robot never says it loves or misses the child, or asks them to come back (04 › Dialogue).
const BONDING = [
	/armasta/iu,
	/igatse/iu,
	/tule tagasi/iu,
	/\bsõber\b/iu,
	/love you/iu,
	/miss you/iu
];

const words = (text: string) => text.toLocaleLowerCase('et').match(/[\p{L}\d]+/gu) ?? [];

/** The first blocklisted word in the text, or null. `fine`: entries of the list that are allowed here. */
export function badWord(text: string, fine: string[] = []): string | null {
	const bad = (list: string[]) => list.filter((s) => !fine.includes(s));
	const [whole, stems] = [bad(WORDS), bad(STEMS)];
	for (const w of words(text))
		if (whole.includes(w) || stems.some((s) => w.startsWith(s))) return w;
	return null;
}

/** One line of plain text, at most 300 characters. */
export const normalise = (text: string) =>
	text
		.normalize('NFC')
		.replace(/[\p{C}\s]+/gu, ' ')
		.trim()
		.slice(0, MAX_INPUT);

export interface Checked {
	text: string; // tidied, with contact details replaced by [eemaldatud]
	blocked: boolean; // never sent: the robot answers with a fixed line
	scrubbed: boolean;
}

/** Layer 1: what may be sent to the model. */
export function checkInput(raw: string): Checked {
	let text = normalise(raw);
	const before = text;
	for (const re of CONTACT) text = text.replace(re, REMOVED);
	return { text, blocked: !text || badWord(text) !== null, scrubbed: text !== before };
}

export const hasContact = (text: string) =>
	CONTACT.some((re) => new RegExp(re.source, re.flags.replace('g', '')).test(text));

/** Layer 4, the first half: true when a robot may say this. The second opinion comes after. */
export const safeOutput = (say: string, fine?: string[]) =>
	badWord(say, fine) === null && !BONDING.some((re) => re.test(say)) && !hasContact(say);
