import { COOKIE, auth } from '#lib/server/auth.ts';
import type { Handle } from '@sveltejs/kit/hooks';

// `/api/parent/*` is for the parent only: no valid session cookie, no answer. (The CSP header is
// set by SvelteKit from `csp` in vite.config.ts.)
export const handle: Handle = ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/api/parent') && !auth.valid(event.cookies.get(COOKIE)))
		return new Response('Unauthorized', { status: 401 });
	return resolve(event);
};
