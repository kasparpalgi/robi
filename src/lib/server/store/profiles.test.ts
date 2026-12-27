import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { News, Profile, childOf, secondsLeft } from '#lib/shared/profile.ts';
import { learn } from '#lib/sim/challenge.ts';
import { createWorld } from '#lib/sim/island.ts';
import { toSave } from '#lib/sim/serialize.ts';
import { createLearningStore } from './learning.ts';
import { createProfileStore } from './profiles.ts';
import { createSettingsStore } from './settings.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

const write = async (path: string, json: unknown) => {
	await mkdir(join(dir, path, '..'), { recursive: true });
	await writeFile(join(dir, path), JSON.stringify(json));
};
const TODAY = '2026-12-24';
const now = () => new Date(`${TODAY}T10:00:00Z`);
const A = { box: 2, due: '2026-12-25', seen: 3, right: 2 };
const TOWER = { won: 2, losses: 1, ease: [0, 3, 0] };

/** The files as they were before task 037. */
async function before() {
	await write('settings.json', {
		pinHash: 'x:y',
		activeWorld: 'saar',
		session: { minutes: 20, perDayMinutes: 45, extraToday: 5 },
		usage: { date: TODAY, seconds: 600 },
		raceLevel: 1,
		reading: true,
		calmMode: true
	});
	await write('learning.json', { A });
	const save = toSave(createWorld(7, { id: 'saar' }), '');
	save.players[0].avatar = { look: 3, color: 6 };
	await write('worlds/saar/world.json', { ...save, challenge: { tower: TOWER } });
}

describe('the garage', () => {
	it('starts with a blue buggy in the forest, and takes only a car and a run that there can be', () => {
		const fresh = Profile.parse({ id: 'k1' }).garage;
		expect(fresh).toEqual({
			car: { kind: 'buggy', color: 6 },
			road: 'forest',
			ghost: false,
			best: {}
		});
		const garage = { car: { kind: 'fire', color: 0 }, road: 'snow', ghost: true };
		const ran = { road: 'snow', level: 2, run: [40, 465, 40, 450] };
		expect(News.parse({ garage, ran })).toMatchObject({ garage, ran });
		for (const bad of [
			{ garage: { ...garage, car: { kind: 'tank', color: 0 } } },
			{ garage: { ...garage, road: 'moon' } },
			{ ran: { ...ran, level: 3 } },
			{ ran: { ...ran, run: [1, 2, 3] } },
			{ ran: { ...ran, run: Array(5000).fill(1) } }
		])
			expect(News.safeParse(bad).success).toBe(false);
	});
});

describe('the first profile', () => {
	it('has the time, the letters and the stars of the child who has played until now', async () => {
		await before();
		const store = createProfileStore(dir, now);
		await store.start();
		const [child, ...others] = await store.load();
		expect(others).toEqual([]);
		expect(child).toMatchObject({
			id: 'k1',
			look: 3,
			color: 6,
			session: { minutes: 20, perDayMinutes: 45, extraToday: 5 },
			usage: { date: TODAY, seconds: 600 },
			raceLevel: 1,
			reading: true,
			challenge: { tower: TOWER, carrots: { won: 0 } }
		});
		expect(await createLearningStore(dir, now).load(child.id)).toEqual({ A });
	});

	it('is kept when the settings and the island are saved without what has moved', async () => {
		await before();
		await createProfileStore(dir, now).start();
		const settings = createSettingsStore(dir);
		await settings.update((s) => void (s.quality = 'low'));
		expect(await settings.load()).toMatchObject({ pinHash: 'x:y', calmMode: true });
		await write('worlds/saar/world.json', toSave(createWorld(7, { id: 'saar' }), ''));
		const again = createProfileStore(dir, now);
		await again.start();
		expect((await again.load())[0]).toMatchObject({
			session: { minutes: 20 },
			challenge: { tower: TOWER }
		});
	});

	it('is a new child where nobody has played', async () => {
		const [child] = await createProfileStore(dir).load();
		expect(childOf(child)).toMatchObject({ id: 'k1', left: 900, reading: false, raceLevel: 0 });
	});

	it('is not made from a damaged file, and a damaged island only costs the stars', async () => {
		await before();
		await writeFile(join(dir, 'worlds/saar/world.json'), '{');
		const store = createProfileStore(dir, now);
		expect((await store.load())[0]).toMatchObject({
			session: { minutes: 20 },
			challenge: { tower: { won: 0 } }
		});
		await writeFile(join(dir, 'settings.json'), '{');
		await expect(store.start()).rejects.toThrow();
		await expect(readFile(join(dir, 'profiles.json'))).rejects.toThrow();
	});
});

describe('two children', () => {
	it('what one plays, wins or learns does not change the other one’s', async () => {
		await before();
		const store = createProfileStore(dir, now);
		const learning = createLearningStore(dir, now);
		const id = await store.add(1, 2);
		expect(id).toBe('k2');
		const [first] = await store.load();
		await Promise.all([
			store.change(id, (p) => {
				p.usage.seconds += 300;
				p.session.minutes = 10;
				p.reading = false;
				learn(p.challenge, 'tower', 0, false);
			}),
			learning.answer(id, 'A', false),
			learning.answer(id, 'M', true)
		]);
		expect((await store.load())[0]).toEqual(first);
		expect(await learning.load('k1')).toEqual({ A });

		await store.change('k1', (p) => {
			p.usage.seconds += 1000;
			learn(p.challenge, 'chest', 2, true);
		});
		await learning.answer('k1', 'I', true);
		expect((await store.load())[1]).toMatchObject({
			look: 1,
			color: 2,
			usage: { seconds: 300 },
			session: { minutes: 10, perDayMinutes: 60 },
			challenge: { tower: { won: 0, losses: 1 }, chest: { won: 0 } }
		});
		expect(Object.keys(await learning.load(id))).toEqual(['A', 'M']);
	});

	it('one goes with everything it has, and the last one stays', async () => {
		await before();
		const store = createProfileStore(dir, now);
		const learning = createLearningStore(dir, now);
		await store.add(1, 2);
		expect(await store.remove('k9')).toBe(false);
		expect(await store.remove('k1')).toBe(true);
		await learning.forget('k1');
		expect(await learning.load('k1')).toEqual({});
		expect(await store.remove('k2')).toBe(false);
		expect((await store.load()).map((p) => p.id)).toEqual(['k2']);
		expect(await store.change('k1', () => {})).toBe(false);
	});
});

describe('the time', () => {
	it('starts each day with no play time and no extra minutes', async () => {
		let day = '2026-01-01T10:00:00Z';
		const store = createProfileStore(dir, () => new Date(day));
		await store.change('k1', (p) => {
			p.usage.seconds = 600;
			p.session.extraToday = 5;
		});
		expect((await store.load())[0].usage.seconds).toBe(600);
		day = '2026-01-02T10:00:00Z';
		const [p] = await store.load();
		expect([p.usage.seconds, p.session.extraToday]).toEqual([0, 0]);
	});

	it('counts what is left of the session and of the day', async () => {
		const [p] = await createProfileStore(dir).load();
		expect(secondsLeft(p)).toBe(900);
		expect(secondsLeft(p, 300)).toBe(600);
		p.usage.seconds = 3500;
		expect(secondsLeft(p)).toBe(100);
		p.session.extraToday = 5;
		expect(secondsLeft(p)).toBe(400);
		p.usage.seconds = 9999;
		expect(secondsLeft(p)).toBe(0);
	});
});
