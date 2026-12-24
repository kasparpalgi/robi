import { et } from '#lib/i18n/et.ts';
import { blueprints } from '#lib/sim/blueprints/index.ts';
import { catalog } from '#lib/sim/catalog/index.ts';
import { PLANTS } from '#lib/sim/robots/menu.ts';
import { LETTERS, isLearnt, optionsFor, shuffle, type Learning } from './learning.ts';

// Writing (doc/plan/09-reading.md, step 3): which words the child is asked to write, and when.

/** The keyboard on the screen, in the order of the alphabet. */
export const ABC = [...'ABDEGHIJKLMNOPRSTUVÕÄÖÜ'];
const LONGEST = 6; // letters in a word that is asked

export interface Word {
	say: string; // its voice id
	picture: string; // a key of `view.thumbs`
	def?: string; // the object that lands when it is written. Without one it is an order for a robot
}
const planted: string[] = Object.values(PLANTS); // Tilk's work
const objects = Object.values(catalog)
	.filter((d) => !d.hidden)
	.map((d): [string, Word] => [
		d.nameEt,
		{ say: d.voiceId, picture: d.id, ...(!planted.includes(d.id) && { def: d.id }) }
	]);
const builds = Object.keys(blueprints).map((id): [string, Word] => [
	et.things[id as keyof typeof et.things],
	{ say: `things.${id}`, picture: `build.${id}` }
]);
/** Every word that has a picture, the shortest first. What Kopp builds goes before an object of the same name. */
export const WORDS: Record<string, Word> = Object.fromEntries(
	[...objects, ...builds]
		.map(([name, word]): [string, Word] => [name.toUpperCase(), word])
		.toSorted(([a], [b]) => a.length - b.length)
);
/** The words that are asked. */
export const ASKED = Object.keys(WORDS).filter(
	(w) => w.length <= LONGEST && [...w].every((l) => LETTERS.includes(l))
);

// `right` never goes down, so a slip later does not take the writing away again.
const rightTimes = (all: Learning, times: number) =>
	LETTERS.filter((l) => (all[l]?.right ?? 0) >= times);
/** The letters the child has found twice. Writing begins when that is all of them. */
export const known = (all: Learning) => rightTimes(all, 2);
export const canWrite = (all: Learning) => known(all).length === LETTERS.length;
/** The keys on the table write too. Before that only the letters on the screen do, in the order A, B, D. */
export const canType = (all: Learning) => rightTimes(all, 4).length === LETTERS.length;

export interface Writing {
	word: string | null; // the word Kopp asks for. Null: the child writes what it wants (⌨️)
	slots: string[]; // the letters so far. '' is still missing
	keys: string[]; // the letters to choose from
	misses: number; // wrong ones for the letter that comes next
	done: boolean;
}

/**
 * The next word to ask for: one that is due, or else a new one. The first time one letter of it is
 * missing, the one the child knows least, and after that the whole word. Null: not yet, or all learnt.
 */
export function pickWord(
	all: Learning,
	today: string,
	{ last = '', locked = [] as string[], random = Math.random } = {}
): Writing | null {
	if (!canWrite(all)) return null;
	const open = ASKED.filter(
		(w) => w !== last && !isLearnt(all, w) && !locked.includes(WORDS[w].def ?? '')
	);
	const due = open
		.filter((w) => all[w]?.due <= today)
		.toSorted((a, b) => all[a].due.localeCompare(all[b].due));
	const word = due[0] ?? open.find((w) => !all[w]);
	if (!word) return null;
	const whole = all[word]?.box > 0;
	const [gap] = shuffle([...word], random).toSorted((a, b) => all[a].box - all[b].box);
	const at = word.indexOf(gap);
	return {
		word,
		slots: [...word].map((l, i) => (whole || i === at ? '' : l)),
		keys: whole ? ABC : optionsFor(all, gap, 6, random),
		misses: 0,
		done: false
	};
}
