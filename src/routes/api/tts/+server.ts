import { error } from '@sveltejs/kit';
import { voices } from '#lib/audio/voices.ts';
import { MAX_CHARS, TooMany, tts } from '#lib/server/speech/tts.ts';
import type { RequestHandler } from './$types';

/** A new line in a robot's voice: `?who=kopp&text=…` → WAV. A GET, so an <audio> can play it. */
export const GET: RequestHandler = async ({ url }) => {
	const who = url.searchParams.get('who') ?? '';
	const text = (url.searchParams.get('text') ?? '').trim();
	if (!Object.hasOwn(voices, who)) error(400, 'bad voice');
	if (!text || text.length > MAX_CHARS) error(400, `1–${MAX_CHARS} characters`);
	const { speaker, speed } = voices[who as keyof typeof voices];
	try {
		const wav = await tts({ text, speaker, speed });
		return new Response(new Uint8Array(wav), {
			headers: { 'content-type': 'audio/wav', 'cache-control': 'private, max-age=86400' }
		});
	} catch (e) {
		if (e instanceof TooMany) error(429, 'too many new lines');
		console.error('tts:', (e as Error).message);
		error(502, 'no speech');
	}
};
