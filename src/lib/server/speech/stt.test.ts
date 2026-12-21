import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Settings } from '#lib/shared/settings.ts';
import { RATE, toWav } from '#lib/shared/wav.ts';
import { createLog } from '../store/log.ts';
import { createSettingsStore } from '../store/settings.ts';
import { PER_MINUTE, configured, createStt, providerOf } from './stt.ts';
import type { SttProvider } from './providers/types.ts';

const wav = toWav(new Float32Array(RATE)); // one second
const audio = new Blob([wav], { type: 'audio/wav' });

let dir: string;
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), 'robi-stt-'))));
afterEach(async () => {
	vi.unstubAllGlobals();
	await rm(dir, { recursive: true });
});

const fake = (transcribe: SttProvider['transcribe']): SttProvider => ({
	id: 'azure',
	usdPerSecond: 0.001,
	transcribe
});
async function hearing(provider: SttProvider | null, stt = true) {
	const settings = createSettingsStore(dir);
	await settings.update((s) => void (s.voice = { tts: true, stt, sttProvider: 'azure' }));
	let now = 0;
	const hear = createStt({
		settings,
		log: createLog(dir),
		provider: () => provider,
		now: () => now
	});
	return { hear, later: (ms: number) => (now += ms) };
}

describe('/api/stt', () => {
	it('answers with the text and stores the text only, never the recording', async () => {
		const { hear } = await hearing(
			fake(async () => ({ text: 'Kopp, ehita torn. Mu telefon on 5123 4567', ms: 12 }))
		);
		expect(await hear(wav)).toEqual({ text: 'Kopp, ehita torn. Mu telefon on 5123 4567' });
		const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
			.filter((f) => f.isFile())
			.map((f) => join(f.parentPath, f.name));
		expect(files.map((f) => f.replace(/.*[\\/]/, '')).toSorted()).toEqual([
			expect.stringMatching(/^ai-.*\.jsonl$/),
			'settings.json'
		]);
		const log = await readFile(
			files.find((f) => f.endsWith('.jsonl'))!,
			'utf8'
		);
		expect(JSON.parse(log)).toMatchObject({
			kind: 'stt',
			input: 'Kopp, ehita torn. [eemaldatud]',
			model: 'azure',
			costUsd: 0.001,
			ms: 12
		});
		for (const f of files) expect(await readFile(f, 'latin1')).not.toContain('RIFF');
	});

	it('sends nothing when voice input is off, the key is missing or the file is not a WAV', async () => {
		const ask = vi.fn(async () => ({ text: '', ms: 0 }));
		expect(await (await hearing(fake(ask), false)).hear(wav)).toEqual({ error: 'off' });
		expect(await (await hearing(null)).hear(wav)).toEqual({ error: 'off' });
		expect(await (await hearing(fake(ask))).hear(new Uint8Array(9))).toEqual({ error: 'bad' });
		expect(ask).not.toHaveBeenCalled();
	});

	it('limits the recordings a minute, and an error is not a crash', async () => {
		const { hear, later } = await hearing(fake(async () => ({ text: 'tere', ms: 1 })));
		for (let i = 0; i < PER_MINUTE; i++) await hear(wav);
		expect(await hear(wav)).toEqual({ error: 'many' });
		later(61_000);
		expect(await hear(wav)).toEqual({ text: 'tere' });
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const down = await hearing(fake(() => Promise.reject(new Error('down'))));
		expect(await down.hear(wav)).toEqual({ error: 'failed' });
	});
});

describe('the providers', () => {
	/** Answers the next request with `body`, and remembers it. */
	function answer(body: unknown, status = 200) {
		const calls: [string, RequestInit][] = [];
		vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
			calls.push([url, init]);
			return Response.json(body, { status });
		});
		return calls;
	}
	const header = (init: RequestInit, name: string) => new Headers(init.headers).get(name);

	it('are there only with their keys', () => {
		expect(configured({})).toEqual([]);
		expect(providerOf('azure', { AZURE_SPEECH_KEY: 'k' })).toBeNull(); // no region
		expect(providerOf('none', { OPENAI_API_KEY: 'k' })).toBeNull();
		const env = { AZURE_SPEECH_KEY: 'k', AZURE_SPEECH_REGION: 'r', OPENAI_API_KEY: 'k' };
		expect(configured({ ...env, UTHPC_API_KEY: 'k' }).map((p) => p.id)).toEqual([
			'azure',
			'openai',
			'uthpc'
		]);
		expect(Settings.parse({}).voice).toMatchObject({ stt: false, sttProvider: 'none' });
	});

	it('Azure gets the WAV itself, in Estonian', async () => {
		const calls = answer({ RecognitionStatus: 'Success', DisplayText: 'Ehita torn. ' });
		const p = providerOf('azure', { AZURE_SPEECH_KEY: 'key', AZURE_SPEECH_REGION: 'northeurope' })!;
		expect((await p.transcribe(audio, 'et')).text).toBe('Ehita torn.');
		const [url, init] = calls[0];
		expect(url).toMatch(/^https:\/\/northeurope\.stt\.speech\.microsoft\.com\/.*language=et-EE/);
		expect(header(init, 'ocp-apim-subscription-key')).toBe('key');
		answer({ RecognitionStatus: 'NoMatch' });
		expect((await p.transcribe(audio, 'et')).text).toBe('');
		answer({}, 401);
		await expect(p.transcribe(audio, 'et')).rejects.toThrow('401');
	});

	it('OpenAI gets the words of the game as a hint', async () => {
		const calls = answer({ text: 'Ehita torn' });
		await providerOf('openai', { OPENAI_API_KEY: 'key' })!.transcribe(audio, 'et');
		const form = calls[0][1].body as FormData;
		expect(calls[0][0]).toBe('https://api.openai.com/v1/audio/transcriptions');
		expect(header(calls[0][1], 'authorization')).toBe('Bearer key');
		expect(form.get('model')).toBe('gpt-transcribe');
		expect(form.getAll('languages[]')).toEqual(['et']);
		expect(form.getAll('keywords[]')).toEqual(expect.arrayContaining(['Kopp', 'Puumaja', 'Uuri']));
		expect((form.get('file') as File).size).toBe(wav.length);
	});

	it('UT HPC can be a server at home, without a key', async () => {
		const calls = answer({ text: 'Ehita torn' });
		const p = providerOf('uthpc', { UTHPC_BASE_URL: 'http://localhost:9000/v1/' })!;
		await p.transcribe(audio, 'et');
		expect(calls[0][0]).toBe('http://localhost:9000/v1/audio/transcriptions');
		expect(header(calls[0][1], 'authorization')).toBeNull();
		expect((calls[0][1].body as FormData).get('language')).toBe('et');
		expect(p.usdPerSecond).toBe(0);
	});
});
