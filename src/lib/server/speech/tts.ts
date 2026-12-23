import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Estonian speech from TartuNLP's Neurokõne. The fixed lines are recorded ahead of time by
// scripts/gen-voices.ts; the cache here is for new lines (the AI's), through /api/tts.

const URL = 'https://api.tartunlp.ai/text-to-speech/v2';
export const MAX_CHARS = 140;
export const PER_MINUTE = 20; // new lines; those in the cache are free
export const KEEP_FILES = 500; // about 100 MB

export interface Speech {
	text: string;
	speaker: string;
	speed: number;
	cut?: readonly [from: number, to: number, louder?: number]; // for scripts/gen-voices.ts only
}
export type Synth = (speech: Speech) => Promise<Buffer>;

/** The name of a recording: it changes when the text, the voice, the speed or the cut does. */
export const speechHash = ({ text, speaker, speed, cut }: Speech) =>
	createHash('sha256')
		.update(JSON.stringify([text, speaker, speed, ...(cut ?? [])]))
		.digest('hex')
		.slice(0, 16);

/** Asks Neurokõne for a line. Returns a WAV file. In the game nobody waits long; a script may. */
export const synthesize = async ({ text, speaker, speed }: Speech, ms = 15_000) => {
	const res = await fetch(URL, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ text, speaker, speed }),
		signal: AbortSignal.timeout(ms)
	});
	if (!res.ok) throw new Error(`Neurokõne answered ${res.status}`);
	const wav = Buffer.from(await res.arrayBuffer());
	if (wav.toString('latin1', 0, 4) !== 'RIFF') throw new Error('Neurokõne sent no WAV');
	return wav;
};

export class TooMany extends Error {}

export function createTts(dir: string, synth: Synth = synthesize, now: () => number = Date.now) {
	let recent: number[] = []; // when the last new lines were asked for
	const running = new Map<string, Promise<Buffer>>();

	async function make(speech: Speech, path: string): Promise<Buffer> {
		recent = recent.filter((t) => t > now() - 60_000);
		if (recent.length >= PER_MINUTE) throw new TooMany();
		recent.push(now());
		const wav = await synth(speech);
		await mkdir(dir, { recursive: true });
		const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`;
		await writeFile(tmp, wav);
		await rename(tmp, path);
		await prune();
		return wav;
	}

	/** Deletes the oldest recordings over the limit. */
	async function prune() {
		const names = (await readdir(dir)).filter((n) => n.endsWith('.wav'));
		if (names.length <= KEEP_FILES) return;
		const files = await Promise.all(
			names.map(async (n) => ({ n, at: (await stat(join(dir, n))).mtimeMs }))
		);
		files.sort((a, b) => b.at - a.at);
		await Promise.all(files.slice(KEEP_FILES).map((f) => rm(join(dir, f.n), { force: true })));
	}

	/** The line as a WAV file, from the cache if it was said before. Throws TooMany when rate-limited. */
	return async function say(speech: Speech): Promise<Buffer> {
		const hash = speechHash(speech);
		const path = join(dir, `${hash}.wav`);
		const cached = await readFile(path).catch(() => null);
		if (cached) return cached;
		// The same line asked for twice at once is made once.
		let job = running.get(hash);
		if (!job) {
			job = make(speech, path).finally(() => running.delete(hash));
			running.set(hash, job);
		}
		return job;
	};
}

export const tts = createTts(join(process.env.DATA_DIR ?? './data', 'tts-cache'));
