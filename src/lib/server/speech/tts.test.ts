import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { PER_MINUTE, TooMany, createTts, speechHash } from './tts.ts';

let dir: string;
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), 'robi-tts-'))));
afterEach(() => rm(dir, { recursive: true }));

const line = (text: string) => ({ text, speaker: 'mari', speed: 1 });

it('the hash follows the text, the speaker and the speed', () => {
	const hashes = [
		line('a'),
		line('b'),
		{ ...line('a'), speed: 2 },
		{ ...line('a'), speaker: 'lee' }
	];
	expect(new Set(hashes.map(speechHash)).size).toBe(4);
	expect(speechHash(line('a'))).toBe(speechHash(line('a')));
});

it('makes a line once and keeps it', async () => {
	let calls = 0;
	const say = createTts(dir, async (s) => (calls++, Buffer.from(s.text)));
	const [a, b] = await Promise.all([say(line('Tere')), say(line('Tere'))]);
	expect([a.toString(), b.toString(), (await say(line('Tere'))).toString()]).toEqual(
		Array(3).fill('Tere')
	);
	expect(calls).toBe(1);
	expect(await readdir(dir)).toEqual([`${speechHash(line('Tere'))}.wav`]);
});

it('limits new lines per minute, but not the ones it has', async () => {
	let now = 0;
	const say = createTts(
		dir,
		async () => Buffer.from('x'),
		() => now
	);
	for (let i = 0; i < PER_MINUTE; i++) await say(line(`rida ${i}`));
	await expect(say(line('veel üks'))).rejects.toThrow(TooMany);
	await expect(say(line('rida 0'))).resolves.toBeTruthy();
	now = 61_000;
	await expect(say(line('veel üks'))).resolves.toBeTruthy();
});

it('a failed line can be asked for again', async () => {
	let ok = false;
	const say = createTts(dir, async () => {
		if (!ok) throw new Error('down');
		return Buffer.from('x');
	});
	await expect(say(line('a'))).rejects.toThrow('down');
	ok = true;
	await expect(say(line('a'))).resolves.toBeTruthy();
});
