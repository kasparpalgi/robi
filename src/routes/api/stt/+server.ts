import { error, json } from '@sveltejs/kit';
import { stt } from '#lib/server/speech/stt.ts';
import { MAX_BYTES } from '#lib/shared/wav.ts';
import type { RequestHandler } from './$types';

const STATUS = { off: 403, bad: 400, many: 429, failed: 502 };

/** What the child said (WAV) → `{ text }`. The recording is not kept. */
export const POST: RequestHandler = async ({ request }) => {
	if (Number(request.headers.get('content-length')) > MAX_BYTES) error(413, 'too long');
	const heard = await stt(new Uint8Array(await request.arrayBuffer()));
	if ('error' in heard) error(STATUS[heard.error], heard.error);
	return json(heard);
};
