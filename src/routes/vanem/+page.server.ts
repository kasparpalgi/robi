import { fail } from '@sveltejs/kit';
import { COOKIE, SESSION_MS, auth, hashPin, validPin } from '#lib/server/auth.ts';
import { settingsStore } from '#lib/server/store/settings.ts';
import { STEPS } from '#lib/sim/onboarding.ts';
import { BadSave, validId, worlds } from '#lib/server/store/worlds.ts';
import type { Actions, PageServerLoad } from './$types';

const cookie = (url: URL) => ({
	path: '/',
	httpOnly: true,
	sameSite: 'strict' as const,
	secure: url.protocol === 'https:',
	maxAge: SESSION_MS / 1000
});

export const load: PageServerLoad = async ({ cookies, url }) => {
	const s = await settingsStore.load();
	if (!s.pinHash) return { state: 'setup' as const };
	if (!auth.valid(cookies.get(COOKIE)))
		return { state: 'login' as const, locked: auth.lockedFor() };
	const asked = url.searchParams.get('world') ?? s.activeWorld;
	const id = validId(asked) ? asked : s.activeWorld;
	const { pinHash: _hidden, ...settings } = s;
	return {
		state: 'open' as const,
		settings,
		id,
		worlds: await worlds.ids(),
		snapshots: await worlds.list(id)
	};
};

/** Every action but setup and login needs the session. */
const parent =
	(run: (a: { form: FormData; url: URL }) => Promise<unknown> | unknown): Actions[string] =>
	async ({ request, cookies, url }) => {
		if (!auth.valid(cookies.get(COOKIE))) return fail(401, { error: 'Sisene PIN-koodiga.' });
		return (await run({ form: await request.formData(), url })) ?? { ok: true };
	};

const num = (f: FormData, k: string) => Number(f.get(k));

export const actions: Actions = {
	setup: async ({ request, cookies, url }) => {
		const s = await settingsStore.load();
		if (s.pinHash) return fail(400, { error: 'PIN on juba olemas.' });
		const f = await request.formData();
		const pin = String(f.get('pin') ?? '');
		if (!validPin(pin)) return fail(400, { error: 'PIN peab olema 4–6 numbrit.' });
		if (pin !== f.get('again')) return fail(400, { error: 'Koodid ei ole ühesugused.' });
		await settingsStore.update((x) => void (x.pinHash = hashPin(pin)));
		cookies.set(COOKIE, auth.open(), cookie(url));
	},

	login: async ({ request, cookies, url }) => {
		const wait = auth.lockedFor();
		if (wait) return fail(429, { error: `Liiga palju katseid. Oota ${Math.ceil(wait / 60)} min.` });
		const s = await settingsStore.load();
		const token =
			s.pinHash && auth.login(String((await request.formData()).get('pin') ?? ''), s.pinHash);
		if (!token) {
			const left = auth.lockedFor();
			return fail(left ? 429 : 401, {
				error: left ? 'Liiga palju katseid. Oota 5 min.' : 'Vale PIN.'
			});
		}
		cookies.set(COOKIE, token, cookie(url));
	},

	logout: async ({ cookies }) => {
		auth.close(cookies.get(COOKIE));
		cookies.delete(COOKIE, { path: '/' });
	},

	save: parent(async ({ form }) => {
		const minutes = num(form, 'minutes');
		const perDay = num(form, 'perDay');
		if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120)
			return fail(400, { error: 'Mänguaeg on 1–120 min.' });
		if (!Number.isInteger(perDay) || perDay < 1 || perDay > 600)
			return fail(400, { error: 'Päevane aeg on 1–600 min.' });
		const quality = form.get('quality') === 'low' ? 'low' : 'high';
		await settingsStore.update((s) => {
			s.session.minutes = minutes;
			s.session.perDayMinutes = perDay;
			s.calmMode = form.has('calm');
			s.voice.tts = form.has('tts');
			s.quality = quality;
		});
	}),

	extra: parent(
		async () => void (await settingsStore.update((s) => void (s.session.extraToday += 5)))
	),

	restore: parent(async ({ form }) => {
		const id = String(form.get('id'));
		if (!validId(id)) return fail(400, { error: 'Vigane maailm.' });
		try {
			await worlds.restore(id, String(form.get('date')));
		} catch (e) {
			if (e instanceof BadSave) return fail(400, { error: 'Seda koopiat ei leitud.' });
			throw e;
		}
	}),

	play: parent(async ({ form }) => {
		const id = String(form.get('id'));
		if (validId(id)) await settingsStore.update((s) => void (s.activeWorld = id));
	}),

	/** The first five minutes again, on the world the game opens, from the avatar on. */
	intro: parent(async () => {
		const { activeWorld: id } = await settingsStore.load();
		const save = await worlds.load(id);
		if (save)
			await worlds.save(id, JSON.stringify({ ...save, intro: { step: STEPS[0].id, base: 0 } }));
		return { ok: true, intro: true };
	}),

	newWorld: parent(async () => {
		const id = `maailm-${Date.now().toString(36)}`;
		await settingsStore.update((s) => void (s.activeWorld = id));
	})
};
