import { nothingOpen, view } from '#lib/game.svelte.ts';
import { letterId } from '#lib/i18n/letters.ts';
import { act } from '#lib/me.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { learn, type Send } from '#lib/learning-client.ts';
import { isoDay, pick } from '#lib/shared/learning.ts';
import { pickSlip } from '#lib/shared/slip.ts';
import { laid } from '#lib/sim/aside.ts';
import type { World } from '#lib/sim/world.ts';

// "Kus on see täht?": now and then, while nothing else goes on, Kopp says the sound of a letter and the
// child finds it among three (doc/plan/09-reading.md). The right one lands on the island as a block. After a
// wrong one, the right one glows and sounds. Nothing is lost, and nobody says "vale". Once the child knows
// the letters, every other question is a word to write (writeTool.ts). And once in a while Piilu has got a letter
// that the child has learnt wrong, and the child puts it right (shared/slip.ts).

const GAP = 180; // seconds between two questions, and before the first
const QUIET = 5; // seconds that nothing has gone on
const SLIP = 4; // every fourth question is Piilu's mistake
const LEAVE = 30; // seconds until a question nobody answers goes away
const GLOW = { right: 900, wrong: 2500 }; // ms
export const FLIGHT = 700; // ms

export interface LetterDeps {
	say: (id: string) => void;
	/** Done when a robot's line is over. */
	saying: (id: string) => Promise<unknown>;
	send: Send; // to the server
	askWord: () => boolean; // false: there is no word to write
	spot: () => Vec3 | null; // where a letter can land, near the child
	screenAt: (at: Vec3) => [number, number] | null;
	landed: (at: Vec3) => void;
	wait?: (ms: number) => Promise<unknown>;
}

/** Free play, and nobody is busy with anything on the screen. */
const isQuiet = (world: World) =>
	nothingOpen() &&
	!(
		world.intro ||
		world.race ||
		world.find ||
		laid(world) ||
		world.quest ||
		world.row ||
		world.calm
	) &&
	!(view.intro || view.speech || view.riding);

export function createLetterTool(world: World, deps: LetterDeps) {
	const { wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = deps;
	let since = 0; // seconds since the last question was over
	let quiet = 0;
	let open = 0; // seconds that this one has been up
	let last = '';
	let lastWord = '';
	let asked = 0;
	let wordNext = true;

	const sound = () => view.letter && deps.say(letterId(view.letter.letter));
	const close = () => void (view.letter = null);

	function show(question: Omit<NonNullable<typeof view.letter>, 'picked' | 'fly'>, line: string) {
		view.letter = { ...question, picked: null, fly: null };
		void deps.saying(line).then(() => view.letter?.picked === null && sound());
		return true;
	}

	/** Asks now, if it is quiet and there is something to ask. `slip`: Piilu's turn. */
	function ask(slip = (asked + 1) % SLIP === 0): boolean {
		if (!view.reading || !view.learning || !isQuiet(world)) return false;
		since = open = 0;
		asked++;
		const mistake = slip && pickSlip(view.learning, { last: lastWord, locked: view.locked });
		if (mistake) {
			lastWord = mistake.slip.word;
			return show(mistake, 'piilu.thisLetter');
		}
		const question = pick(view.learning, isoDay(), last);
		if ((wordNext || !question) && deps.askWord()) {
			wordNext = false;
			return true;
		}
		wordNext = true;
		if (!question) return false;
		last = question.letter;
		return show(question, 'kopp.whichLetter');
	}

	return {
		ask,
		sound,
		close,
		/** Once a frame, with the seconds since the last one. */
		frame(dt: number) {
			const s = Math.min(dt, 1); // a page that was hidden does not come back with a question
			quiet = isQuiet(world) ? quiet + s : 0;
			since = view.letter || view.writing || view.intro ? 0 : since + s;
			if (view.letter && view.letter.picked === null && (open += s) > LEAVE) close();
			if (since >= GAP && quiet >= QUIET) ask();
		},
		/** The child taps one of the three. */
		async choose(picked: string) {
			const q = view.letter;
			if (!q || q.picked !== null) return;
			const { letter, slip } = q;
			const right = picked === letter;
			q.picked = picked;
			learn(letter, right, deps.send);
			sound();
			await wait(right ? GLOW.right : GLOW.wrong);
			if (slip) deps.say('piilu.thanksLetter');
			const at = right ? deps.spot() : null;
			if (at && view.letter) {
				view.letter.fly = deps.screenAt(at);
				await wait(FLIGHT);
			}
			close();
			const color = Math.floor(Math.random() * 10); // not white, not grey
			if (at) act(world, { t: 'dropLetter', letter, at, color }, ({ ok }) => ok && deps.landed(at));
		}
	};
}
