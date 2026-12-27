import { error, json } from '@sveltejs/kit';
import { aiOn } from '#lib/server/ai/index.ts';
import { maker } from '#lib/server/maker.ts';
import { canHear } from '#lib/server/speech/stt.ts';
import { profileStore } from '#lib/server/store/profiles.ts';
import { settingsStore } from '#lib/server/store/settings.ts';
import { keepBest } from '#lib/shared/garage.ts';
import { News, childOf } from '#lib/shared/profile.ts';
import { learn } from '#lib/sim/challenge.ts';
import type { RequestHandler } from './$types';

/** What the game needs: the world to open, who can play and how long. Nothing secret. A guest plays as one, and chooses nobody, and is told no name. */
export const GET: RequestHandler = async ({ locals }) => {
	const [s, all] = await Promise.all([settingsStore.load(), profileStore.load()]);
	return json({
		world: s.activeWorld,
		children: locals.guest ? [{ ...childOf(all[0]), name: '' }] : all.map(childOf),
		calm: s.calmMode,
		quality: s.quality,
		tts: s.voice.tts,
		stt: canHear(s),
		ai: aiOn(s),
		maker: maker.on && aiOn(s)
	});
};

/** News of the child who plays. */
export const POST: RequestHandler = async ({ request }) => {
	const news = News.safeParse(await request.json().catch(() => null));
	if (!news.success) error(400, 'bad news');
	const { who, seconds = 0, raced, ran, garage, face } = news.data;
	const known = await profileStore.change(who, (p) => {
		p.usage.seconds += seconds;
		if (raced) learn(p.challenge, raced.kind, raced.level, raced.won);
		if (ran) keepBest(p.garage, ran.road, ran.level, ran.run);
		Object.assign(p.garage, garage);
		Object.assign(p, face);
	});
	if (!known) error(404, 'no such child');
	return new Response(null, { status: 204 });
};
