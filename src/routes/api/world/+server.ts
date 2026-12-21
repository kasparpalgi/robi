import { error, json } from '@sveltejs/kit';
import { BadSave, MAX_BYTES, validId, worlds } from '#lib/server/store/worlds.ts';
import type { RequestHandler } from './$types';

const idOf = (url: URL) => {
	const id = url.searchParams.get('id') ?? 'main';
	if (!validId(id)) error(400, 'bad world id');
	return id;
};

/** The saved world with the robots' memory as `ai`, or 204 when there is none yet (a 404 would show as an error in the console). */
export const GET: RequestHandler = async ({ url }) => {
	const id = idOf(url);
	const world = await worlds.load(id);
	if (!world) return new Response(null, { status: 204 });
	return json({ ...world, ai: await worlds.loadAi(id) });
};

async function put({ url, request }: Parameters<RequestHandler>[0]) {
	const id = idOf(url);
	if (Number(request.headers.get('content-length')) > MAX_BYTES) error(413, 'too big');
	try {
		await worlds.save(id, await request.text());
	} catch (e) {
		if (e instanceof BadSave) error(400, e.message);
		throw e;
	}
	return new Response(null, { status: 204 });
}

export const PUT: RequestHandler = put;
export const POST: RequestHandler = put; // navigator.sendBeacon can only POST
