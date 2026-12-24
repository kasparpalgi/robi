import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSettingsStore } from './settings.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('settings store', () => {
	it('starts with the defaults and keeps changes', async () => {
		const store = createSettingsStore(dir);
		const s = await store.load();
		expect([s.activeWorld, s.pinHash, s.ai.mode]).toEqual(['main', null, 'off']);
		await Promise.all([
			store.update((x) => void (x.quality = 'low')),
			store.update((x) => void (x.calmMode = true))
		]);
		const again = await store.load();
		expect([again.quality, again.calmMode]).toEqual(['low', true]);
	});
});
