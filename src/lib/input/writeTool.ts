import { closePanels, view } from '#lib/game.svelte.ts';
import { et } from '#lib/i18n/et.ts';
import { letterId } from '#lib/i18n/letters.ts';
import { learn, type Send } from '#lib/learning-client.ts';
import { isoDay } from '#lib/shared/learning.ts';
import { ABC, WORDS, canWrite, pickWord } from '#lib/shared/writing.ts';
import { hearOrder, type HeardOrder } from '#lib/sim/robots/hear.ts';

// Writing (doc/plan/09-reading.md, step 3): Kopp asks for a missing letter or a whole word, or the child
// writes one of its own with ⌨️. A word that is written gets built: a robot's order to say ✔ to, or the
// thing itself lands beside the child. A wrong letter only wobbles.

const HELP = 2; // wrong letters until the right one glows
const LEAVE = 30; // seconds until a word nobody writes goes away
const LONGEST = 12;
const LOOK = 900; // ms: the finished word stays up

export interface WriteDeps {
	say: (id: string) => void;
	/** Done when it has been said. */
	saying: (id: string) => Promise<unknown>;
	send: Send; // to the server
	show: (order: HeardOrder) => void; // in the command builder
	land: (def: string) => boolean; // an object beside the child. False: there is no room
	wait?: (ms: number) => Promise<unknown>;
}

export function createWriteTool(deps: WriteDeps) {
	const { say, saying, send, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = deps;
	let idle = 0; // seconds since the last letter
	let last = '';
	let helped = false; // a letter of this word had to glow

	const sound = () => view.writing?.word && say(WORDS[view.writing.word].say);

	/** Makes what the word says. Gives back the word it was taken for: TRON is TORN. */
	function make(text: string): string | null {
		const def = WORDS[text]?.def;
		if (def) {
			closePanels();
			if (!deps.land(def)) say('kopp.failed');
			return text;
		}
		const order = hearOrder(text);
		if (!order) return null;
		deps.show(order);
		const { thing } = order;
		return thing ? { ...et.things, ...et.places }[thing as 'house'].toUpperCase() : text;
	}

	async function finish(word: string, letter: string) {
		const mine = view.writing!;
		mine.done = true;
		learn(word, !helped, send);
		await saying(letterId(letter));
		await Promise.all([saying(WORDS[word].say), wait(LOOK)]);
		if (view.writing === mine) make(word); // unless the child has gone on to something else
	}

	return {
		sound,
		/** ⌨️: the child's own word. */
		open() {
			closePanels();
			view.writing = { word: null, slots: [], keys: ABC, misses: 0, done: false };
		},
		/** Kopp asks for a word, if there is one to ask. */
		ask(): boolean {
			const next =
				view.learning && pickWord(view.learning, isoDay(), { last, locked: view.locked });
			if (!next) return false;
			view.writing = next;
			const mine = view.writing;
			last = next.word!;
			idle = 0;
			helped = false;
			const line = next.slots.some(Boolean) ? 'kopp.missingLetter' : 'kopp.writeWord';
			void saying(line).then(() => view.writing === mine && !mine.done && sound());
			return true;
		},
		/** A letter, from the screen or the keyboard. False: it is the wrong one. */
		press(letter: string): boolean {
			const w = view.writing;
			if (!w || w.done) return true;
			idle = 0;
			if (!w.word) {
				if (w.slots.length < LONGEST) (w.slots.push(letter), say(letterId(letter)));
				return true;
			}
			const at = w.slots.indexOf('');
			const right = w.word[at];
			if (letter !== right) {
				if (++w.misses === HELP) say(letterId(right));
				return false;
			}
			w.slots[at] = letter;
			learn(letter, w.misses < HELP, send);
			helped ||= w.misses >= HELP;
			w.misses = 0;
			if (w.slots.includes('')) say(letterId(letter));
			else void finish(w.word, letter);
			return true;
		},
		erase: () => void (view.writing?.word === null && view.writing.slots.pop()),
		/** ✔ under the child's own word. The letters that belong in it were right. */
		done() {
			const w = view.writing;
			if (!w || w.word || !w.slots.length) return;
			const typed = new Set(w.slots);
			const word = make(w.slots.join(''));
			if (!word) return say('kopp.unknownWord');
			for (const letter of typed) if (word.includes(letter)) learn(letter, true, send);
		},
		/** Once a frame, with the seconds since the last one. */
		frame(dt: number) {
			if (view.writing?.word && !view.writing.done && (idle += Math.min(dt, 1)) > LEAVE)
				view.writing = null;
		}
	};
}

export type WriteTool = ReturnType<typeof createWriteTool>;
export const needsHelp = (misses: number) => misses >= HELP;
/** After `canWrite` the button ⌨️ is there. */
export const mayWrite = () => view.reading && Boolean(view.learning && canWrite(view.learning));
