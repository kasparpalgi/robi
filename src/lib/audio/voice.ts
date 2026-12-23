import { view } from '#lib/game.svelte.ts';
import { bank, type Robot, type Speaker } from '#lib/i18n/bank.ts';
import { voices } from './voices.ts';

// The voices of the game. Robot lines wait for each other, so two never talk at once. The name of
// a button is said at once: a newer name replaces an older one, but it never cuts off a robot.

interface Speech {
	src: string;
	who: Speaker;
	text: string;
	icons: string;
	backup?: string; // a recording to play when this one does not
	over?: () => void; // called when it ends, however it ends
}
/** Plays a file and calls `done` once, at its end or when it cannot be played. */
export type Play = (src: string, rate: number, done: (ok: boolean) => void) => void;

const SILENT_MS = 3000; // how long a bubble stays when there is no sound
const LATE_MS = 8000; // a new line that has not started by now is not worth waiting for

export function createVoice(play: Play, show: (speech: Speech | null) => void) {
	let queue: Speech[] = [];
	let current: Speech | null = null;
	let turn = 0; // a line that was replaced must not end the one after it
	let on = true;

	function next() {
		const mine = ++turn;
		const before = current;
		current = queue.shift() ?? null;
		show(current);
		before?.over?.();
		if (!current) return;
		const end = () => mine === turn && next();
		if (!on) return void setTimeout(end, SILENT_MS);
		const { who, src, backup } = current;
		const last = (ok: boolean) => {
			if (ok || who === 'narrator') end();
			else setTimeout(end, SILENT_MS); // no sound: leave the bubble up for a while
		};
		const { rate } = voices[who];
		play(src, rate, (ok) => (ok || !backup ? last(ok) : play(backup, rate, last)));
	}

	return {
		/**
		 * Says a line of the bank by its id, or any other text in a robot's voice (through /api/tts). An
		 * `answer` to the child goes before what the robots still have to say to each other. `backup` is
		 * the bank line it plays when the server cannot make the new one in time.
		 */
		say(what: string, who: Robot = 'kopp', answer = false, backup?: string) {
			const line = Object.hasOwn(bank, what) ? bank[what] : undefined;
			const speech: Speech = line
				? { src: `/voice/${what}.ogg`, icons: '', ...line }
				: {
						src: `/api/tts?${new URLSearchParams({ who, text: what })}`,
						who,
						text: what,
						icons: '💬',
						...(backup && { backup: `/voice/${backup}.ogg` })
					};
			if (speech.who === 'narrator') {
				if (!on || current?.src === speech.src) return;
				queue = queue.filter((s) => s.who !== 'narrator');
				queue.unshift(speech);
				if (!current || current.who === 'narrator') next();
			} else {
				const first = queue.findIndex((s) => s.who !== 'narrator');
				queue.splice(answer && first >= 0 ? first : queue.length, 0, speech);
				if (!current) next();
			}
		},
		/** Says a line and waits until it is over. A name of the narrator's that can't be said now is not waited for. */
		async saying(id: string) {
			this.say(id);
			const mine = [current, ...queue.filter((s) => s.who !== 'narrator')].find(
				(s) => s?.src === `/voice/${id}.ogg`
			);
			if (mine) await new Promise<void>((done) => (mine.over = done));
		},
		/** Drops what is being said and what waits: something new starts now. */
		hush() {
			const dropped = queue;
			queue = [];
			next();
			for (const s of dropped) s.over?.();
		},
		/** The parent's switch: without sound, the robots still show their bubbles. */
		enable(value: boolean) {
			on = value;
		}
	};
}

let audio: HTMLAudioElement | undefined;
const playFile: Play = (src, rate, done) => {
	audio ??= document.querySelector<HTMLAudioElement>('audio#voice') ?? new Audio();
	const late = setTimeout(() => done(false), LATE_MS);
	audio.onplaying = () => clearTimeout(late);
	audio.onended = () => done(true);
	audio.onerror = () => (clearTimeout(late), done(false));
	audio.src = src;
	audio.preservesPitch = false; // so that the rate moves the pitch too
	audio.playbackRate = rate;
	audio.play().catch((e) => {
		// Not allowed before the first tap. (An AbortError only means that a newer line took over.)
		clearTimeout(late);
		if (e.name === 'NotAllowedError') done(false);
	});
};

export const voice = createVoice(playFile, (s) => {
	view.speech = s && s.who !== 'narrator' ? { who: s.who, text: s.text, icons: s.icons } : null;
});
