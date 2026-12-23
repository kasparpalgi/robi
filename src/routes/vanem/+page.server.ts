import { fail } from '@sveltejs/kit';
import { COOKIE, SESSION_MS, auth, hashPin, validPin } from '#lib/server/auth.ts';
import { hub } from '#lib/server/together.ts';
import { linksOf } from '#lib/server/gate.ts';
import { aiOn, canReach } from '#lib/server/ai/index.ts';
import { hasClaude } from '#lib/server/ai/providers/claude-code.ts';
import { KEYS, configured } from '#lib/server/speech/stt.ts';
import { aiLog } from '#lib/server/store/log.ts';
import { learningStore } from '#lib/server/store/learning.ts';
import { settingsStore } from '#lib/server/store/settings.ts';
import { Provider, Settings } from '#lib/shared/settings.ts';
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
	const logDays = await aiLog.days();
	const logDay = url.searchParams.get('log') ?? logDays[0] ?? '';
	return {
		state: 'open' as const,
		settings,
		learning: await learningStore.load(),
		links: linksOf(),
		id,
		worlds: await worlds.ids(),
		snapshots: await worlds.list(id),
		ai: {
			reachable: canReach(s.ai.planner),
			claude: hasClaude(),
			on: aiOn(s),
			logDays,
			logDay,
			log: (await aiLog.read(logDay)).reverse()
		},
		keys: KEYS,
		ready: configured().map((p) => p.id)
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
		const level = Settings.shape.raceLevel.safeParse(num(form, 'raceLevel'));
		if (!level.success) return fail(400, { error: 'Vali võistluste raskus.' });
		const quality = form.get('quality') === 'low' ? 'low' : 'high';
		await settingsStore.update((s) => {
			s.session.minutes = minutes;
			s.session.perDayMinutes = perDay;
			s.raceLevel = level.data;
			s.reading = form.has('reading');
			s.calmMode = form.has('calm');
			s.voice.tts = form.has('tts');
			s.quality = quality;
		});
	}),

	/** Voice input: on or off, and which service listens (VoicePanel.svelte). */
	voice: parent(async ({ form }) => {
		const id = String(form.get('provider'));
		const on = form.has('stt');
		if (id !== 'none' && !Object.hasOwn(KEYS, id)) return fail(400, { error: 'Vali teenus.' });
		if (on && !configured().some((p) => p.id === id))
			return fail(400, { error: 'Vali teenus, mille võti on serveris olemas.' });
		await settingsStore.update((s) => {
			s.voice.stt = on;
			s.voice.sttProvider = id as typeof s.voice.sttProvider;
		});
	}),

	/** The AI mode, the models, the caps (doc/plan/06-safety.md › The parent area). */
	ai: parent(async ({ form }) => {
		const mode = String(form.get('mode'));
		const [calls, budget] = [num(form, 'dailyCalls'), num(form, 'budget')];
		const model = (k: string) => String(form.get(k) ?? '').trim();
		if (!['off', 'with-parent', 'solo'].includes(mode))
			return fail(400, { error: 'Vali AI režiim.' });
		const provider = Provider.safeParse(form.get('provider'));
		if (!provider.success) return fail(400, { error: 'Vali, kes vastab.' });
		if (!Number.isInteger(calls) || calls < 0 || calls > 1000)
			return fail(400, { error: 'Päevas on 0–1000 küsimust.' });
		if (!(budget >= 0 && budget <= 100)) return fail(400, { error: 'Kuu eelarve on 0–100 $.' });
		const roles = ['planner', 'talker', 'checker'] as const;
		if (!roles.every((r) => /^[\w.:/-]{1,80}$/.test(model(r))))
			return fail(400, { error: 'Vigane mudeli nimi.' });
		await settingsStore.update((s) => {
			s.ai.mode = mode as typeof s.ai.mode;
			s.ai.dailyCalls = calls;
			s.ai.monthlyBudgetUsd = budget;
			s.ai.check = form.has('check');
			for (const r of roles) Object.assign(s.ai[r], { provider: provider.data, model: model(r) });
		});
	}),

	/** "Olen siin": AI for the next 3 hours in the "with a parent nearby" mode. */
	here: parent(
		async () =>
			void (await settingsStore.update((s) => void (s.ai.hereUntil = Date.now() + 3 * 3600_000)))
	),

	extra: parent(
		async () => void (await settingsStore.update((s) => void (s.session.extraToday += 5)))
	),

	restore: parent(async ({ form }) => {
		const id = String(form.get('id'));
		if (!validId(id)) return fail(400, { error: 'Vigane maailm.' });
		try {
			await worlds.restore(id, String(form.get('date')));
			hub.replaced(id);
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
