import type { Line, Speaker } from '#lib/i18n/bank.ts';

// Who speaks with which Neurokõne voice (hear them all in static/voice/samples/). `speaker` and
// `speed` are in the recording: after changing them, run `npm run voices`. `rate` is applied while
// playing: it shifts the pitch and the tempo together, which gives each robot its character.
export const voices: Record<Speaker, { speaker: string; speed: number; rate: number }> = {
	narrator: { speaker: 'mari', speed: 1, rate: 1 },
	kopp: { speaker: 'tambet', speed: 1, rate: 0.94 }, // low and steady
	tilk: { speaker: 'vesta', speed: 1, rate: 1.06 }, // bright and gentle
	piilu: { speaker: 'luukas', speed: 1, rate: 1.08 } // small and quick
};

/** How a line of the bank is recorded (scripts/gen-voices.ts). */
export const recordingOf = ({ text, who, speed, cut }: Line) => ({
	text,
	speaker: voices[who].speaker,
	speed: speed ?? voices[who].speed,
	...(cut && { cut })
});

export const SPEAKERS = [
	'albert',
	'indrek',
	'kalev',
	'kylli',
	'lee',
	'liivika',
	'luukas',
	'mari',
	'meelis',
	'peeter',
	'tambet',
	'vesta'
] as const;
