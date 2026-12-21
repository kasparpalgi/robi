import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// The AI gateway with AI off (a new server's default) and no key: the game still gets plans from
// the offline matcher, and nothing about the provider reaches the browser.

test('with AI off, /api/ai/plan answers from the offline matcher', async ({ request }) => {
	const exact = await (
		await request.post('/api/ai/plan', {
			data: { text: 'Ehita mulle suur puumaja, kus on bassein ja kolm liumäge' }
		})
	).json();
	expect(exact).toMatchObject({ source: 'offline', line: 'kopp.ok1' });
	expect(exact.plan.build.parts.map((p: { template: string }) => p.template)).toEqual([
		'treehouse',
		'pool'
	]);

	const free = await (
		await request.post('/api/ai/plan', { data: { text: 'ehita mulle lendav loss', robot: 'kopp' } })
	).json();
	expect(free).toMatchObject({ offline: true, line: 'kopp.ok1', plan: { robot: 'kopp' } });

	const none = await (
		await request.post('/api/ai/plan', { data: { text: 'räägi mulle lugu', robot: 'tilk' } })
	).json();
	expect(none).toEqual({ offline: true, plan: null, line: 'tilk.aiOff' });

	const unsafe = await (
		await request.post('/api/ai/plan', { data: { text: 'ehita püss' } })
	).json();
	expect(unsafe).toEqual({ blocked: true, line: 'kopp.notThat' });
	expect((await request.post('/api/ai/plan', { data: { robot: 'kopp' } })).status()).toBe(400);
});

test('no key or provider address is in the browser bundle', () => {
	const files = (dir: string): string[] =>
		readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
			d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]
		);
	const text = files('build/client')
		.map((f) => readFileSync(f, 'latin1'))
		.join('\n');
	for (const secret of [
		'ANTHROPIC_API_KEY',
		'api.anthropic.com',
		'OPENAI_BASE_URL',
		'api.openai.com',
		'AZURE_SPEECH_KEY',
		'stt.speech.microsoft.com',
		'UTHPC_API_KEY',
		'sk-ant-',
		'@anthropic-ai'
	])
		expect(text.includes(secret), secret).toBe(false); // not toContain: that prints the whole bundle
	expect(text.length).toBeGreaterThan(1000); // the bundle is there
});
