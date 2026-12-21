import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { et } from '#lib/i18n/et.ts';
import { hearOrder } from '#lib/sim/robots/hear.ts';
import type { SttProvider } from './providers/types.ts';

// The child's recordings for choosing a speech-to-text provider: `data/stt-samples/<wish>.wav` and
// `samples.json`, file name → what was said. Recorded on purpose, by the parent and the child together at
// /vanem/haal, and deleted there with one button. (What is said in the game is never stored.)

export type WishId = keyof typeof et.wishes;
export const isWish = (id: string): id is WishId => Object.hasOwn(et.wishes, id);

export interface Sample {
	name: string;
	text: string; // what was said
	wav: Uint8Array<ArrayBuffer>;
}

export function createSamples(dir: string) {
	const index = join(dir, 'samples.json');
	const list = async (): Promise<Record<string, string>> =>
		JSON.parse(await readFile(index, 'utf8').catch(() => '{}'));
	let queue: Promise<unknown> = Promise.resolve(); // two recordings at once must not lose one

	return {
		/** The wishes that have a recording. */
		done: async () => Object.keys(await list()).map((file) => file.replace(/\.wav$/, '')),
		save(id: WishId, wav: Uint8Array) {
			const run = queue.then(async () => {
				await mkdir(dir, { recursive: true, mode: 0o700 });
				await writeFile(join(dir, `${id}.wav`), wav, { mode: 0o600 });
				const all = { ...(await list()), [`${id}.wav`]: et.wishes[id] };
				await writeFile(index, JSON.stringify(all, null, '\t'), { mode: 0o600 });
			});
			queue = run.catch(() => {});
			return run;
		},
		read: (id: WishId) => readFile(join(dir, `${id}.wav`)).catch(() => null),
		all: async (): Promise<Sample[]> =>
			Promise.all(
				Object.entries(await list()).map(async ([file, text]) => ({
					name: file.replace(/\.wav$/, ''),
					text,
					wav: new Uint8Array(await readFile(join(dir, file)))
				}))
			),
		clear: () => rm(dir, { recursive: true, force: true })
	};
}

export const samples = createSamples(join(process.env.DATA_DIR ?? './data', 'stt-samples'));

const words = (text: string) => text.toLocaleLowerCase('et').match(/[\p{L}\d]+/gu) ?? [];

/** Word errors: words changed, missing or added, to turn what was said into what was heard. */
export function wordErrors(said: string, heard: string) {
	const [a, b] = [words(said), words(heard)];
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	a.forEach((word, i) => {
		const next = [i + 1];
		b.forEach((w, j) =>
			next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + Number(word !== w)))
		);
		row = next;
	});
	return { errors: row[b.length], of: a.length };
}

export interface Score {
	id: string;
	wer: number; // word error rate, 0 is perfect
	understood: number; // samples from which the game got the right order: what the child notices
	of: number;
	ms: number; // the median answer time
	heard: { name: string; said: string; heard: string; ok: boolean }[];
}

/** Every sample through every provider, one at a time, so that the times are fair. */
export async function compare(all: Sample[], providers: SttProvider[]): Promise<Score[]> {
	const order = (text: string) => JSON.stringify(hearOrder(text));
	const scores: Score[] = [];
	for (const p of providers) {
		const heard: Score['heard'] = [];
		const times: number[] = [];
		let [errors, of] = [0, 0];
		for (const { name, text, wav } of all) {
			const r = await p
				.transcribe(new Blob([wav], { type: 'audio/wav' }), 'et')
				.catch((e: Error) => ({ text: '', ms: null, error: e.message }));
			if (r.ms !== null) times.push(r.ms);
			const w = wordErrors(text, r.text);
			errors += w.errors;
			of += w.of;
			const shown = 'error' in r ? `(viga: ${r.error})` : r.text;
			heard.push({ name, said: text, heard: shown, ok: order(r.text) === order(text) });
		}
		times.sort((a, b) => a - b);
		scores.push({
			id: p.id,
			wer: of ? errors / of : 0,
			understood: heard.filter((h) => h.ok).length,
			of: all.length,
			ms: times[Math.floor(times.length / 2)] ?? 0,
			heard
		});
	}
	return scores.toSorted((a, b) => b.understood - a.understood || a.wer - b.wer || a.ms - b.ms);
}
