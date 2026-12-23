import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { learningStore } from '#lib/server/store/learning.ts';
import { LETTERS } from '#lib/shared/learning.ts';
import { WORDS } from '#lib/shared/writing.ts';
import type { RequestHandler } from './$types';

const Answer = z.object({
	letter: z.enum([...LETTERS, ...Object.keys(WORDS)]),
	right: z.boolean()
});

/** What the child has learnt to read. */
export const GET: RequestHandler = async () => json(await learningStore.load());

/** One answer: a letter that was found or written, or a word that was written. */
export const POST: RequestHandler = async ({ request }) => {
	const body = Answer.safeParse(await request.json().catch(() => null));
	if (!body.success) error(400, 'bad answer');
	await learningStore.answer(body.data.letter, body.data.right);
	return new Response(null, { status: 204 });
};
