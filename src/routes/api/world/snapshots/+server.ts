import { error, json } from '@sveltejs/kit';
import { validId, worlds } from '#lib/server/store/worlds.ts';
import type { RequestHandler } from './$types';

/** The dates of the daily snapshots, newest first. */
export const GET: RequestHandler = async ({ url }) => {
	const id = url.searchParams.get('id') ?? 'main';
	if (!validId(id)) error(400, 'bad world id');
	return json(await worlds.list(id));
};
