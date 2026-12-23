import { error } from '@sveltejs/kit';
import { hub } from '#lib/server/together.ts';
import { validId } from '#lib/server/store/worlds.ts';
import { Say, type Hear } from '#lib/shared/together.ts';
import type { RequestHandler } from './$types';

/** What the other computers do, as server-sent events, for as long as the page is open. */
export const GET: RequestHandler = ({ url, locals }) => {
	const id = url.searchParams.get('id') ?? '';
	const world = url.searchParams.get('world') ?? '';
	if (!/^[\w-]{8,64}$/.test(id) || !validId(world)) error(400, 'bad id');
	const was = url.searchParams.get('was');
	let left: (() => void) | null = null;
	let open = true;
	const text = new TextEncoder();
	const body = new ReadableStream<Uint8Array>({
		start(stream) {
			left = hub.join({
				id,
				world,
				guest: locals.guest,
				was: was === 'owner' || was === 'visitor' ? was : undefined,
				tell: (msg: Hear) => {
					if (open) stream.enqueue(text.encode(`data: ${JSON.stringify(msg)}\n\n`));
				},
				close: () => {
					if (open) stream.close();
					open = false;
				}
			});
			if (!left) stream.close();
		},
		cancel() {
			open = false;
			left?.();
		}
	});
	return new Response(body, {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }
	});
};

export const POST: RequestHandler = async ({ url, request }) => {
	const msg = Say.safeParse(await request.json().catch(() => null));
	if (!msg.success) error(400, 'bad message');
	if (!hub.say(url.searchParams.get('id') ?? '', msg.data)) error(410, 'not connected');
	return new Response(null, { status: 204 });
};
