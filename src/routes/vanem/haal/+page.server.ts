import { fail, redirect } from '@sveltejs/kit';
import { COOKIE, auth } from '#lib/server/auth.ts';
import { compare, samples } from '#lib/server/speech/samples.ts';
import { configured } from '#lib/server/speech/stt.ts';
import type { Actions, PageServerLoad } from './$types';

// The recording page: the child says 10 wishes, and the services are compared on them.

export const load: PageServerLoad = async ({ cookies }) => {
	if (!auth.valid(cookies.get(COOKIE))) redirect(303, '/vanem');
	return { done: await samples.done(), ready: configured().map((p) => p.id) };
};

export const actions: Actions = {
	compare: async ({ cookies }) => {
		if (!auth.valid(cookies.get(COOKIE))) return fail(401);
		return { scores: await compare(await samples.all(), configured()) };
	},
	clear: async ({ cookies }) => {
		if (!auth.valid(cookies.get(COOKIE))) return fail(401);
		await samples.clear();
	}
};
