import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { learningStore } from '#lib/server/store/learning.ts';
import { profileStore } from '#lib/server/store/profiles.ts';
import { LETTERS } from '#lib/shared/learning.ts';
import { FIRST } from '#lib/shared/profile.ts';
import { WORDS } from '#lib/shared/writing.ts';
import type { RequestHandler } from './$types';

const Answer = z.object({
	letter: z.enum([...LETTERS, ...Object.keys(WORDS)]),
	right: z.boolean()
});

const whoOf = (url: URL) => url.searchParams.get('who') ?? FIRST;

/** What the child has learnt to read. */
export const GET: RequestHandler = async ({ url }) => json(await learningStore.load(whoOf(url)));

/** One answer: a letter that was found or written, or a word that was written. */
export const POST: RequestHandler = async ({ url, request }) => {
	const body = Answer.safeParse(await request.json().catch(() => null));
	if (!body.success) error(400, 'bad answer');
	const who = whoOf(url);
	if (!(await profileStore.load()).some((p) => p.id === who)) error(404, 'no such child');
	await learningStore.answer(who, body.data.letter, body.data.right);
	return new Response(null, { status: 204 });
};
