import { error } from '@sveltejs/kit';
import { isWish, samples } from '#lib/server/speech/samples.ts';
import { MAX_BYTES, secondsOf } from '#lib/shared/wav.ts';
import type { RequestHandler } from './$types';

// The child's recordings for the provider test. Under /api/parent, so only with the parent's PIN.

const wish = (url: URL) => {
	const id = url.searchParams.get('id') ?? '';
	return isWish(id) ? id : error(400, 'unknown wish');
};

export const GET: RequestHandler = async ({ url }) => {
	const wav = await samples.read(wish(url));
	if (!wav) error(404, 'not recorded');
	return new Response(new Uint8Array(wav), {
		headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' }
	});
};

export const PUT: RequestHandler = async ({ url, request }) => {
	const id = wish(url);
	if (Number(request.headers.get('content-length')) > MAX_BYTES) error(413, 'too long');
	const wav = new Uint8Array(await request.arrayBuffer());
	if (secondsOf(wav) === null) error(400, 'not a recording');
	await samples.save(id, wav);
	return new Response(null, { status: 204 });
};
