import { error } from '@sveltejs/kit';
import { validId, worlds } from '#lib/server/store/worlds.ts';
import type { RequestHandler } from './$types';

/** A world as a JSON file to keep. */
export const GET: RequestHandler = async ({ url }) => {
	const id = url.searchParams.get('id') ?? '';
	if (!validId(id)) error(400, 'bad world id');
	const world = await worlds.load(id);
	if (!world) error(404, 'no such world');
	return new Response(JSON.stringify(world), {
		headers: {
			'content-type': 'application/json',
			'content-disposition': `attachment; filename="${id}.json"`
		}
	});
};
