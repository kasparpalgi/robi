import { COOKIE, auth } from '#lib/server/auth.ts';
import { GATE, guestMay, roleOf } from '#lib/server/gate.ts';
import { profileStore } from '#lib/server/store/profiles.ts';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';

export const init: ServerInit = async () => {
	await profileStore.start().catch((e) => console.error('profiles.json', e)); // the game goes on without
};

const CLOSED = `<!doctype html><html lang="et"><meta name="viewport" content="width=device-width"><title>ROBI MÄNGUD</title>
<body style="font:24px system-ui;display:grid;place-content:center;text-align:center;min-height:90vh"><p style="font-size:96px;margin:0">🤖🔑</p><p>Siia saab kutse lingiga.</p><p style="font-size:18px">Vanem leiab lingi seadmest, kus mäng juba avaneb: Vanema ala › Kutsu mängima.</p>`;

// Who may come in at all (server/gate.ts), and `/api/parent/*` is for the parent only: no valid session
// cookie, no answer. (The CSP header is set by SvelteKit from `csp` in vite.config.ts.)
export const handle: Handle = ({ event, resolve }) => {
	const { pathname } = event.url;
	const role = roleOf(event.cookies.get(GATE));
	event.locals.guest = role !== 'family';
	if (!pathname.startsWith('/tere/')) {
		if (!role)
			return new Response(CLOSED, {
				status: 401,
				headers: { 'content-type': 'text/html; charset=utf-8' }
			});
		if (role === 'guest' && !guestMay(event.request.method, pathname))
			return new Response('Forbidden', { status: 403 });
	}
	if (pathname.startsWith('/api/parent') && !auth.valid(event.cookies.get(COOKIE)))
		return new Response('Unauthorized', { status: 401 });
	return resolve(event);
};
