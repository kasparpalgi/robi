import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld } from '#lib/sim/island.ts';
import { toSave } from '#lib/sim/serialize.ts';
import { BadSave, KEEP_SNAPSHOTS, createStore } from './worlds.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

const text = (seed = 1, id = 'main') =>
	JSON.stringify(toSave(createWorld(seed, { id }), '2026-01-01T00:00:00Z'));
const file = (...p: string[]) => join(dir, 'worlds', 'main', ...p);

describe('world store', () => {
	it('has no world until one is saved, then returns it', async () => {
		const store = createStore(dir);
		expect(await store.load('main')).toBeNull();
		await store.save('main', text(7));
		expect((await store.load('main'))?.seed).toBe(7);
	});

	it('rejects bad input and keeps the old save', async () => {
		const store = createStore(dir);
		await store.save('main', text(7));
		for (const bad of ['{', '{"version":1}', text(8, 'other'), 'x'.repeat(6 * 1024 * 1024)])
			await expect(store.save('main', bad)).rejects.toBeInstanceOf(BadSave);
		await expect(store.load('../x')).rejects.toBeInstanceOf(BadSave);
		expect((await store.load('main'))?.seed).toBe(7);
	});

	it('survives a write that was cut off: the old world.json stays whole', async () => {
		const store = createStore(dir);
		await store.save('main', text(7));
		// What a killed server leaves behind: half a file under the temporary name.
		await writeFile(file('world.json.dead.tmp'), text(9).slice(0, 500));
		expect((await store.load('main'))?.seed).toBe(7);
		await store.save('main', text(9));
		expect(JSON.parse(await readFile(file('world.json'), 'utf8')).seed).toBe(9);
		expect(
			(await readdir(file())).filter((n) => n.includes('.tmp') && n !== 'world.json.dead.tmp')
		).toEqual([]);
	});

	it('keeps one snapshot per day, at most 30', async () => {
		let day = new Date('2026-01-01T10:00:00Z');
		const store = createStore(dir, () => day);
		await store.save('main', text(1));
		await store.save('main', text(2)); // same day: the first one stays
		expect(await store.list('main')).toEqual(['2026-01-01']);
		expect(JSON.parse(await readFile(file('snapshots', '2026-01-01.json'), 'utf8')).seed).toBe(1);

		for (let d = 1; d <= 40; d++) {
			day = new Date(Date.UTC(2026, 0, 1 + d, 10));
			await store.save('main', text(d));
		}
		const kept = await store.list('main');
		expect(kept).toHaveLength(KEEP_SNAPSHOTS);
		expect(kept[0]).toBe('2026-02-10');
		expect(kept.at(-1)).toBe('2026-01-12');
	});

	it('keeps what the robots remember in ai.json, apart from the world', async () => {
		const store = createStore(dir);
		const none = { memory: { kopp: [], tilk: [], piilu: [] }, favourites: {} };
		expect(await store.loadAi('main')).toEqual(none);
		const kopp = [{ day: 2, kind: 'built', what: 'tower', with: 'child' }];
		const ai = { memory: { kopp, tilk: [], piilu: [] }, favourites: { tower: 3 } };
		await store.save('main', JSON.stringify({ ...JSON.parse(text(7)), ai }));
		expect(await store.loadAi('main')).toEqual(ai);
		expect(JSON.parse(await readFile(file('world.json'), 'utf8'))).not.toHaveProperty('ai');
		// A save without a memory, or with a damaged one, still saves the world and leaves the memory alone.
		await store.save('main', JSON.stringify({ ...JSON.parse(text(8)), ai: { memory: 'x' } }));
		expect((await store.load('main'))?.seed).toBe(8);
		expect(await store.loadAi('main')).toEqual(ai);
		await writeFile(file('ai.json'), '{');
		expect(await store.loadAi('main')).toEqual(none);
	});

	it('keeps a save that came too late beside the island, and it can be taken back', async () => {
		const store = createStore(dir, () => new Date('2026-03-03T18:05:09Z'));
		await store.save('main', text(5));
		await store.aside('main', text(6));
		expect((await store.load('main'))?.seed).toBe(5);
		expect(await store.list('main')).toEqual(['2026-03-03T180509', '2026-03-03']);
		await expect(store.aside('main', '{')).rejects.toBeInstanceOf(BadSave);
		await store.restore('main', '2026-03-03T180509');
		expect((await store.load('main'))?.seed).toBe(6);
	});

	it('restores a snapshot', async () => {
		const store = createStore(dir, () => new Date('2026-03-03T00:00:00Z'));
		await store.save('main', text(5));
		await store.save('main', text(6));
		await store.restore('main', '2026-03-03');
		expect((await store.load('main'))?.seed).toBe(5);
		await expect(store.restore('main', '2026-03-04')).rejects.toBeInstanceOf(BadSave);
		await expect(store.restore('main', '../x')).rejects.toBeInstanceOf(BadSave);
	});
});
