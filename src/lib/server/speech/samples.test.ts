import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import type { SttProvider } from './providers/types.ts';
import { compare, createSamples, wordErrors } from './samples.ts';

it('counts the words that were changed, missing or added', () => {
	expect(wordErrors('Kopp, ehita torn!', 'kopp ehita torn')).toEqual({ errors: 0, of: 3 });
	expect(wordErrors('Kopp, ehita torn!', 'Kop ehita')).toEqual({ errors: 2, of: 3 });
	expect(wordErrors('tule siia', 'no tule siia')).toEqual({ errors: 1, of: 2 });
	expect(wordErrors('tule siia', '')).toEqual({ errors: 2, of: 2 });
});

it('keeps the recordings, compares the providers on them, and forgets them', async () => {
	const dir = await mkdtemp(join(tmpdir(), 'robi-samples-'));
	const store = createSamples(join(dir, 'stt-samples'));
	expect(await store.all()).toEqual([]);
	await Promise.all([
		store.save('tower', new Uint8Array([1])),
		store.save('come', new Uint8Array([2]))
	]);
	expect((await store.done()).toSorted()).toEqual(['come', 'tower']);

	const says = (id: string, texts: Record<number, string>) =>
		({
			id,
			usdPerSecond: 0,
			transcribe: async (audio: Blob) => {
				const text = texts[new Uint8Array(await audio.arrayBuffer())[0]];
				if (text === undefined) throw new Error('answered 500');
				return { text, ms: 5 };
			}
		}) as SttProvider;
	const scores = await compare(await store.all(), [
		says('openai', { 1: 'Kopp, ehita torn' }),
		says('azure', { 1: 'Kop ehita torm', 2: 'Piilu, tule siia' })
	]);
	expect(scores.map((s) => [s.id, s.understood, s.of, +s.wer.toFixed(2)])).toEqual([
		['azure', 2, 2, 0.33],
		['openai', 1, 2, 0.5]
	]);
	expect(scores[1].heard.find((h) => h.name === 'come')?.heard).toContain('answered 500');

	await store.clear();
	expect(await store.done()).toEqual([]);
	await rm(dir, { recursive: true });
});
