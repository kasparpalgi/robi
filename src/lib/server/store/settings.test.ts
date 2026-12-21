import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { secondsLeft } from '#lib/shared/settings.ts';
import { createSettingsStore } from './settings.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('settings store', () => {
	it('starts with the defaults and keeps changes', async () => {
		const store = createSettingsStore(dir);
		const s = await store.load();
		expect([s.session.minutes, s.session.perDayMinutes, s.pinHash, s.ai.mode]).toEqual([
			15,
			60,
			null,
			'off'
		]);
		await Promise.all([
			store.update((x) => void (x.session.minutes = 5)),
			store.update((x) => void (x.calmMode = true))
		]);
		const again = await store.load();
		expect([again.session.minutes, again.calmMode]).toEqual([5, true]);
	});

	it('starts each day with no play time and no extra minutes', async () => {
		let day = '2026-01-01T10:00:00Z';
		const store = createSettingsStore(dir, () => new Date(day));
		await store.update((s) => {
			s.usage.seconds = 600;
			s.session.extraToday = 5;
		});
		expect((await store.load()).usage.seconds).toBe(600);
		day = '2026-01-02T10:00:00Z';
		const s = await store.load();
		expect([s.usage.seconds, s.session.extraToday]).toEqual([0, 0]);
	});

	it('counts what is left of the session and of the day', async () => {
		const s = await createSettingsStore(dir).load();
		expect(secondsLeft(s)).toBe(900);
		expect(secondsLeft(s, 300)).toBe(600);
		s.usage.seconds = 3500;
		expect(secondsLeft(s)).toBe(100);
		s.session.extraToday = 5;
		expect(secondsLeft(s)).toBe(400);
		s.usage.seconds = 9999;
		expect(secondsLeft(s)).toBe(0);
	});
});
