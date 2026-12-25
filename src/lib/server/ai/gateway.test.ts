import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Settings } from '#lib/shared/settings.ts';
import type { AiLogEntry } from '../store/log.ts';
import { createGateway, defaultProvider } from './gateway.ts';
import { ProviderError, type LlmProvider } from './providers/types.ts';

// Recorded replies stand in for the model, so no call leaves the machine.
const recorded = (name: string) => readFileSync(`tests/fixtures/ai/${name}`, 'utf8');
const usage = { input: 2000, cachedInput: 5000, output: 600 };
const WISH = 'Ehita mulle suur puumaja, kus on bassein ja kolm liumäge';
const FREE = 'Ehita mulle lendav loss pilvede peale'; // not every word is known offline

const TALKER = { talker: { model: 'talker' } }; // a name of its own: the checker is Haiku too

function setup(
	replies: string[],
	ai: object = {},
	check = true,
	id: LlmProvider['id'] = 'anthropic'
) {
	let s = Settings.parse({ ai: { mode: 'solo', check, ...ai } });
	const log: Omit<AiLogEntry, 't'>[] = [];
	const asked: string[] = [];
	const provider: LlmProvider = {
		id,
		async generate({ model, messages }) {
			asked.push(model);
			if (model === 'claude-haiku-5-5')
				return { data: { suitable: !messages[0].content.includes('loll'), reason: '' }, usage };
			const text = replies.shift() ?? '';
			try {
				return { data: JSON.parse(text), usage };
			} catch {
				throw new ProviderError('not JSON', usage);
			}
		}
	};
	const gateway = createGateway({
		settings: {
			load: async () => structuredClone(s),
			update: async (f) => (f(s), (s = structuredClone(s)))
		},
		log: { append: async (e) => void log.push(e) },
		env: {},
		provider: () => provider,
		now: () => new Date('2026-12-21T12:00:00Z')
	});
	return { gateway, log, asked, settings: () => s };
}

describe('the AI gateway', () => {
	it('answers a wish with a checked plan, and counts its cost', async () => {
		const t = setup([recorded('treehouse.json')]);
		const r = await t.gateway.plan(FREE);
		expect(r).toMatchObject({ source: 'ai' });
		expect(t.asked).toEqual(['claude-sonnet-5-5', 'claude-haiku-5-5']);
		expect(t.log.map((e) => [e.kind, e.blocked])).toEqual([
			['check', undefined],
			['plan', undefined]
		]);
		expect(t.settings().ai.calls.count).toBe(2);
		expect(t.settings().ai.spentThisMonthUsd).toBeGreaterThan(0.009);
	});

	it('never passes on an unknown template or broken JSON: one retry, then offline', async () => {
		const t = setup([recorded('unknown-template.json'), recorded('broken.txt')]);
		const r = await t.gateway.plan(FREE);
		expect(r).toMatchObject({ offline: true, line: 'kopp.ok1' });
		expect('plan' in r && r.plan?.build.parts[0].template).toBe('castle'); // the offline matcher's
		expect(t.log.map((e) => e.blocked)).toEqual(['invalid', 'invalid']);
		expect(t.settings().ai.calls.count).toBe(2); // both cost money
	});

	it('retries once and takes a good second answer', async () => {
		const t = setup([recorded('broken.txt'), recorded('treehouse.json')], {}, false);
		expect(await t.gateway.plan(FREE)).toMatchObject({ source: 'ai' });
	});

	it('answers an exact wish offline, at no cost', async () => {
		const t = setup([]);
		expect(await t.gateway.plan(WISH)).toMatchObject({ source: 'offline', line: 'kopp.ok1' });
		expect(t.asked).toEqual([]);
		expect(t.log[0].model).toBe('offline');
	});

	it('blocks an unsafe wish before the model, and an unsafe answer after it', async () => {
		const t = setup([]);
		expect(await t.gateway.plan('ehita mulle püss', 'piilu')).toEqual({
			blocked: true,
			line: 'piilu.notThat'
		});
		expect(t.asked).toEqual([]);
		const rude = JSON.parse(recorded('treehouse.json'));
		const u = setup([JSON.stringify({ ...rude, say: 'See on üks loll ja igav maja.' })], {}, false);
		expect(await u.gateway.plan(FREE)).toEqual({ blocked: true, line: 'kopp.notThat' });
		const v = setup([JSON.stringify({ ...rude, say: 'Ehitan sulle lolli maja.' })]); // the second opinion says no
		expect(await v.gateway.plan(FREE)).toMatchObject({ blocked: true });
		expect(v.log.at(-1)!.blocked).toBe('output');
	});

	it('is offline when AI is off, over the budget, or has no key', async () => {
		for (const ai of [{ mode: 'off' }, { monthlyBudgetUsd: 0 }, { dailyCalls: 0 }]) {
			const t = setup([recorded('treehouse.json')], ai);
			expect(await t.gateway.plan(FREE, 'tilk')).toMatchObject({ offline: true });
			expect(t.asked).toEqual([]);
		}
		const t = setup([]);
		expect(await t.gateway.plan('räägi mulle lugu', 'tilk')).toEqual({
			offline: true,
			plan: null,
			line: 'tilk.aiOff'
		});
	});

	it('talks: one safe line, or a wish for the planner', async () => {
		const say = 'Tere! Mis värvi torni ehitame?';
		const t = setup([JSON.stringify({ say, wish: false })], TALKER);
		expect(await t.gateway.talk('Tere, Kopp!', 'kopp', 'Game day 2.')).toEqual({ say });
		expect(t.log.map((e) => [e.kind, e.blocked])).toEqual([
			['check', undefined],
			['talk', undefined]
		]);
		const w = setup([JSON.stringify({ say: 'Olgu.', wish: true })], TALKER);
		expect(await w.gateway.talk('lennuk oleks tore')).toEqual({ wish: true });
		expect(w.log.map((e) => e.kind)).toEqual(['talk']); // nothing to check: it is not said
	});

	it('never says a line that is too long, unsafe or asked for with bad words', async () => {
		const long = JSON.stringify({ say: 'a'.repeat(141), wish: false });
		const t = setup([long, long], TALKER);
		expect(await t.gateway.talk('Tere!', 'tilk')).toEqual({ offline: true, line: 'tilk.aiOff' });
		const love = setup([JSON.stringify({ say: 'Ma armastan sind!', wish: false })], TALKER);
		expect(await love.gateway.talk('Tere!')).toEqual({ blocked: true, line: 'kopp.notThat' });
		const bad = setup([], TALKER);
		expect(await bad.gateway.talk('sa oled loll')).toEqual({ blocked: true, line: 'kopp.notThat' });
		expect(bad.asked).toEqual([]);
	});

	it('counts no money for the subscription, but still the calls a day', async () => {
		const free = { monthlyBudgetUsd: 0 };
		const t = setup([recorded('flying-car.json')], free, true, 'claude-code');
		expect(await t.gateway.plan(FREE)).toMatchObject({ source: 'ai' });
		expect(t.settings().ai).toMatchObject({ spentThisMonthUsd: 0, calls: { count: 2 } });
		const u = setup([], { dailyCalls: 0 }, true, 'claude-code');
		expect(await u.gateway.plan(FREE)).toMatchObject({ offline: true });
	});

	it('asks the subscription where there is one, else the API key', () => {
		const ref = Settings.parse({}).ai.planner;
		expect(ref.provider).toBe('claude-code');
		expect(defaultProvider(ref, {}, true)?.id).toBe('claude-code');
		expect(defaultProvider(ref, { ANTHROPIC_API_KEY: 'k' }, false)?.id).toBe('anthropic');
		expect(defaultProvider(ref, {}, false)).toBeNull();
		const key = { ...ref, provider: 'anthropic' as const };
		expect(defaultProvider(key, { ANTHROPIC_API_KEY: 'k' }, true)?.id).toBe('anthropic');
	});

	describe('🛠️', () => {
		const said = (text: string) => [{ by: 'child' as const, text }];
		const task = { title: 'Turbonupp', what: 'A turbo button in the boat race.' };
		const reply = (say: string[], t: object | null = null) => JSON.stringify({ say, task: t });

		it('answers the older child, with a task or without', async () => {
			const t = setup([reply(['Vrumm!'], task), reply(['Tere!'])]);
			expect(await t.gateway.maker(said('Pane paadile turbo!'))).toEqual({ say: ['Vrumm!'], task });
			expect(await t.gateway.maker(said('Tere'))).toEqual({ say: ['Tere!'], task: null });
			expect(t.log.filter((e) => e.kind === 'maker').map((e) => e.input)).toEqual([
				'Pane paadile turbo!',
				'Tere'
			]);
		});

		it('never says or writes down what is not fit for it', async () => {
			for (const bad of [
				reply(['Mine perse!']),
				reply(['Sa oled loll!']), // the second opinion's
				reply(['Olgu!'], { ...task, title: 'Püss igale robotile' }),
				reply(['Olgu!'], { ...task, what: 'Send the score to mari@example.com every day.' })
			])
				expect(await setup([bad]).gateway.maker(said('Tee midagi'))).toEqual({
					line: 'kopp.notThat'
				});
		});

		it('may joke with words that the small ones never hear', async () => {
			const say = 'Zombid? Päris relvi ei saa, veekahuri saad.';
			const older = setup([reply([say])]);
			expect(await older.gateway.maker(said('Tee zombid'))).toMatchObject({ say: [say] });
			const small = setup([JSON.stringify({ say, wish: false })], TALKER);
			expect(await small.gateway.talk('Tere')).toEqual({ blocked: true, line: 'kopp.notThat' });
		});

		it('says that it rests when there is no AI or no good answer', async () => {
			const off = setup([], { mode: 'off' });
			expect(await off.gateway.maker(said('Tere'))).toEqual({ line: 'kopp.aiOff' });
			const long = reply(['a'.repeat(200)]);
			expect(await setup([long, long]).gateway.maker(said('Tere'))).toEqual({
				line: 'kopp.aiOff'
			});
		});
	});
});
