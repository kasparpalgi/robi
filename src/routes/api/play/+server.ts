import { error, json } from '@sveltejs/kit';
import { aiOn } from '#lib/server/ai/index.ts';
import { canHear } from '#lib/server/speech/stt.ts';
import { settingsStore } from '#lib/server/store/settings.ts';
import { secondsLeft } from '#lib/shared/settings.ts';
import type { RequestHandler } from './$types';

/** What the game needs: the world to open and how long it may be played. Nothing secret. */
const answer = (s: Awaited<ReturnType<typeof settingsStore.load>>) => ({
	world: s.activeWorld,
	left: secondsLeft(s),
	session: s.session.minutes * 60,
	calm: s.calmMode,
	raceLevel: s.raceLevel,
	reading: s.reading,
	quality: s.quality,
	tts: s.voice.tts,
	stt: canHear(s),
	ai: aiOn(s)
});

export const GET: RequestHandler = async () => json(answer(await settingsStore.load()));

/** The game reports the seconds played since its last report. */
export const POST: RequestHandler = async ({ request }) => {
	const { seconds } = (await request.json().catch(() => ({}))) as { seconds?: unknown };
	if (typeof seconds !== 'number' || !(seconds >= 0) || seconds > 120) error(400, 'bad seconds');
	return json(answer(await settingsStore.update((s) => void (s.usage.seconds += seconds))));
};
