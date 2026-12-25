import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { maker } from '#lib/server/maker.ts';
import { Said } from '#lib/shared/maker.ts';
import type { RequestHandler } from './$types';

// 🛠️ (server/maker.ts). Closed to guests, as every address that gate.ts doesn't list for them.

const Talk = z.object({ who: z.string(), said: Said.min(1).max(40) });
const Yes = z.object({ who: z.string(), id: z.string() });

async function read<T extends { who: string }>(request: Request, body: z.ZodType<T>): Promise<T> {
	const sent = body.safeParse(await request.json().catch(() => null));
	if (!sent.success) error(400, 'bad body');
	if (!(await maker.may(sent.data.who))) error(403, 'not for this child');
	return sent.data;
}

/** The tasks asked for, and how far they are. */
export const GET: RequestHandler = async () => json(await maker.list());

/** What the child said → Kopp's answer, and perhaps a task to say ✔ to. */
export const POST: RequestHandler = async ({ request }) => {
	const { who, said } = await read(request, Talk);
	return json(await maker.talk(who, said));
};

/** ✔ */
export const PUT: RequestHandler = async ({ request }) => {
	const { who, id } = await read(request, Yes);
	return json({ line: await maker.start(who, id) });
};
