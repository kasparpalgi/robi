// Hears from the loudness alone when somebody starts to speak and when they have finished, so that a child
// has time to think and nobody has to hold a button.

const QUIET = 0.012; // loudness (RMS): below this it is never speech
const LOUD = 0.05; // above this it always is, however noisy the room
const SURE = 3; // loud readings in a row: a click or a bump is shorter
const PAUSE = 1500; // ms of silence that end it: a six-year-old stops between words
const LONGEST = 7000;
const PATIENCE = 20_000; // how long to wait for the first word

export function createEar() {
	let floor = Infinity; // the quietest so far: the room itself
	let loud = 0;
	let first = 0;
	let last = 0;
	let started: number | null = null;

	return {
		/** When the first word began (ms), or null when nobody has spoken. */
		get started() {
			return started;
		},
		/** Takes the loudness at a time (ms, from 0). True when it is over: they finished, or nobody spoke. */
		hear(level: number, ms: number): boolean {
			floor = Math.min(floor, level);
			if (level > Math.min(LOUD, Math.max(QUIET, floor * 3))) {
				if (!loud++) first = ms;
				if (loud >= SURE) {
					started ??= first;
					last = ms;
				}
			} else loud = 0;
			return started === null ? ms > PATIENCE : ms - last > PAUSE || ms - started > LONGEST;
		}
	};
}
