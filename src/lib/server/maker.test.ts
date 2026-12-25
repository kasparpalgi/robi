import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MakerAnswer, Said, Task } from '#lib/shared/maker.ts';
import { PER_DAY, createMaker } from './maker.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

const task: Task = { title: 'Turbonupp', what: 'A turbo button in the boat race.' };
const said: Said = [{ by: 'child', text: 'Pane paadile turbo!' }];

function setup(answer: MakerAnswer | { line: string } = { say: ['Vrumm!'], task }) {
	const t = {
		added: [] as Task[],
		files: [] as string[],
		known: [] as string[],
		down: false,
		day: 1
	};
	const maker = createMaker({
		dir,
		queue: {
			async add(one) {
				if (t.down) throw new Error('no internet');
				return `0${50 + t.added.push(one)}-turbonupp`;
			},
			files: async () => t.files
		},
		children: async () => [
			{ id: 'k1', maker: false },
			{ id: 'k2', maker: true }
		],
		answer: async (_, asked) => (t.known.push(asked), answer),
		now: () => new Date(`2026-12-${10 + t.day}T12:00:00Z`)
	});
	const offer = async () => {
		const reply = await maker.talk('k2', said);
		return ('say' in reply && reply.offer?.id) || '';
	};
	return { maker, offer, t };
}

describe('🛠️ on the server', () => {
	it('is only for a child whose parent has turned it on, and only with a repository', async () => {
		const { maker } = setup();
		expect(await Promise.all(['k1', 'k2', 'k3'].map(maker.may))).toEqual([false, true, false]);
		const none = createMaker({
			dir,
			queue: null,
			children: async () => [{ id: 'k2', maker: true }],
			answer: async () => ({ line: '' })
		});
		expect([none.on, await none.may('k2')]).toEqual([false, false]);
	});

	it('makes nothing before ✔, and a task only once', async () => {
		const { maker, offer, t } = setup();
		const id = await offer();
		expect(t.added).toEqual([]);
		expect(await maker.start('k2', 'another')).toBe('kopp.failed');
		expect(await Promise.all([maker.start('k2', id), maker.start('k2', id)])).toContain(
			'kopp.makerSent'
		);
		expect(await maker.start('k2', id)).toBe('kopp.failed');
		expect(t.added).toEqual([task]);
	});

	it('forgets an offer when the talk goes on', async () => {
		const { maker, offer, t } = setup();
		const id = await offer();
		await offer();
		expect(await maker.start('k2', id)).toBe('kopp.failed');
		expect(t.added).toEqual([]);
	});

	it('can only talk, and passes on a line of the bank', async () => {
		expect(await setup({ say: ['Tere!'], task: null }).maker.talk('k2', said)).toEqual({
			say: ['Tere!'],
			offer: null
		});
		expect(await setup({ line: 'kopp.aiOff' }).maker.talk('k2', said)).toEqual({
			line: 'kopp.aiOff'
		});
	});

	it('lets ✔ be tried again when GitHub was away', async () => {
		const { maker, offer, t } = setup();
		const id = await offer();
		t.down = true;
		expect(await maker.start('k2', id)).toBe('kopp.failed');
		t.down = false;
		expect(await maker.start('k2', id)).toBe('kopp.makerSent');
	});

	it('takes a few a day', async () => {
		const { maker, offer, t } = setup();
		for (let i = 0; i < PER_DAY; i++)
			expect(await maker.start('k2', await offer())).toBe('kopp.makerSent');
		expect(await maker.start('k2', await offer())).toBe('kopp.makerFull');
		t.day++;
		expect(await maker.start('k2', await offer())).toBe('kopp.makerSent');
	});

	it('knows from the file names what is ready, and tells the model', async () => {
		const { maker, offer, t } = setup();
		for (let i = 0; i < 3; i++) await maker.start('k2', await offer());
		t.day++; // the list of files is a minute old at most
		t.files = ['051-turbonupp-DONE.md', '052-turbonupp-BLOCKED.md', '053-turbonupp-TODO.md'];
		expect((await maker.list()).map((a) => a.state)).toEqual(['done', 'blocked', 'waiting']);
		await offer();
		expect(t.known.at(-1)).toContain('- Turbonupp (done)');
	});
});
