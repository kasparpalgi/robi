import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLearningStore } from './learning.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('learning store', () => {
	it('starts empty and keeps every answer, also two at once', async () => {
		const store = createLearningStore(dir, () => new Date('2026-01-01T10:00:00Z'));
		expect(await store.load('k1')).toEqual({});
		await Promise.all([store.answer('k1', 'A', true), store.answer('k1', 'M', false)]);
		expect(await createLearningStore(dir).load('k1')).toEqual({
			A: { box: 1, due: '2026-01-02', seen: 1, right: 1 },
			M: { box: 0, due: '2026-01-01', seen: 1, right: 0 }
		});
	});

	it('does not write over a damaged file', async () => {
		await writeFile(join(dir, 'learning.json'), '{"A":{"box":9}}');
		const store = createLearningStore(dir);
		await expect(store.answer('k1', 'A', true)).rejects.toThrow();
		await expect(store.load('k1')).rejects.toThrow();
	});
});
