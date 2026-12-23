import { error, redirect } from '@sveltejs/kit';
import { GATE, roleOf } from '#lib/server/gate.ts';
import type { RequestHandler } from './$types';

/** The link that lets a device in. It keeps the key, and the address without it opens. */
export const GET: RequestHandler = ({ params, cookies, url }) => {
	if (!roleOf(params.key)) error(404, 'Not Found');
	cookies.set(GATE, params.key, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 400 * 24 * 3600
	});
	redirect(303, '/');
};
