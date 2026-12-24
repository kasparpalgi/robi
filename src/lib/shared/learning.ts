import { z } from 'zod';

// What the child has learnt to read (doc/plan/09-reading.md): one small record for each letter and
// each word, in `data/learning.json` and not in the world, so a new island doesn't forget it. Pure functions on it.

const LEARNT = 4; // the last box: never asked on its own again
export const Learnt = z.object({
	box: z.int().min(0).max(LEARNT), // how many times it was right when it was due, less the mistakes
	due: z.string(), // YYYY-MM-DD: not asked before this day
	seen: z.int().min(0),
	right: z.int().min(0)
});
export type Learnt = z.infer<typeof Learnt>;
export const Learning = z.record(z.string(), Learnt); // by "M" or "MAJA"
export type Learning = z.infer<typeof Learning>;

/** In the order they are taught: first the letters of the child's own things (MAJA, PUU, TORN, KALA). */
export const LETTERS = [...'AIUMLSTKORNEPJVHÄÕDGBÖÜ'];
const DAYS = [0, 1, 3, 7, 0]; // until it is asked again, by box (the last one never is)
const NEW = 3; // letters at once that have not been right on two different days
const KNOWN = 2; // from this box on
/** Letters that look or sound alike: two of a group are never in one question. */
const ALIKE = ['BDGPKT', 'OÕÖ', 'ÖÜ', 'AÄ', 'ÄE', 'UÜ', 'UV', 'IJ', 'MN', 'PR'];
export const alike = (a: string, b: string) => ALIKE.some((g) => g.includes(a) && g.includes(b));

export const isoDay = (now = new Date()) => now.toISOString().slice(0, 10);
const later = (day: string, days: number) => isoDay(new Date(Date.parse(day) + days * 86_400_000));

export const isLearnt = (all: Learning, letter: string) => all[letter]?.box === LEARNT;

/** The record after one more answer. A right one before its day is only counted. */
export function answer(record: Learnt | undefined, right: boolean, today: string): Learnt {
	const was = record ?? { box: 0, due: today, seen: 0, right: 0 };
	const now = { ...was, seen: was.seen + 1, right: was.right + Number(right) };
	if (right && was.due > today) return now;
	const box = Math.min(LEARNT, Math.max(0, was.box + (right ? 1 : -1)));
	return { ...now, box, due: later(today, DAYS[box]) };
}

export function shuffle<T>(list: T[], random: () => number): T[] {
	const all = [...list];
	for (let i = all.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[all[i], all[j]] = [all[j], all[i]];
	}
	return all;
}

/** So many letters to choose from, the right one among them: first ones that the child knows, and never two alike. */
export function optionsFor(all: Learning, letter: string, count: number, random = Math.random) {
	const box = (l: string) => all[l]?.box ?? -1; // -1: not met yet
	const known = LETTERS.filter((l) => box(l) >= KNOWN);
	const others = [
		...shuffle(known, random),
		...LETTERS.filter((l) => box(l) >= 0 && box(l) < KNOWN),
		...LETTERS.filter((l) => box(l) < 0)
	];
	const options = [letter];
	for (const l of others)
		if (options.length < count && !options.some((o) => o === l || alike(o, l))) options.push(l);
	return shuffle(options, random);
}

export interface Question {
	letter: string;
	options: string[]; // three, the letter among them
}
/**
 * The next question: a letter that is due, or else a new one, among two that the child knows (at the
 * beginning, two of the first ones). Not `last` again while there is another. Null: nothing for today.
 */
export function pick(
	all: Learning,
	today: string,
	last = '',
	random: () => number = Math.random
): Question | null {
	const queue = LETTERS.filter((l) => all[l] && !isLearnt(all, l) && all[l].due <= today).sort(
		(a, b) => all[a].due.localeCompare(all[b].due)
	);
	const fresh = LETTERS.find((l) => !all[l]);
	if (fresh && LETTERS.filter((l) => all[l]?.box < KNOWN).length < NEW) queue.push(fresh);
	const letter = queue.find((l) => l !== last) ?? queue[0];
	return letter ? { letter, options: optionsFor(all, letter, 3, random) } : null;
}

/** The parent's three rows. */
export const rows = (all: Learning) => ({
	learnt: LETTERS.filter((l) => isLearnt(all, l)),
	now: LETTERS.filter((l) => all[l] && !isLearnt(all, l)),
	notYet: LETTERS.filter((l) => !all[l])
});
