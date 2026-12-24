import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { isoDay } from '#lib/shared/learning.ts';
import { FIRST, Profile } from '#lib/shared/profile.ts';
import { P1 } from '#lib/shared/save.ts';
import { createJsonStore } from './json.ts';
import { createStore } from './worlds.ts';

/** `data/profiles.json`: the children who play. There is always at least one. */
export function createProfileStore(dir: string, now: () => Date = () => new Date()) {
	/** Until there is a file: the child of before task 037, from the settings and the island of that time. */
	async function first() {
		const old = await readFile(join(dir, 'settings.json'), 'utf8').then(JSON.parse, (e) => {
			if (e.code !== 'ENOENT') throw e;
			return {};
		});
		const { session, usage, reading, raceLevel, activeWorld = 'main' } = old;
		const world = await createStore(dir)
			.load(activeWorld)
			.catch(() => null); // a damaged one is a new island
		const avatar = world?.players.find((p) => p.id === P1)?.avatar;
		const { challenge } = world ?? {};
		return [{ id: FIRST, ...avatar, session, usage, reading, raceLevel, challenge }];
	}
	const store = createJsonStore(
		dir,
		'profiles.json',
		(raw) => {
			const all = z.array(Profile).min(1).parse(raw);
			const date = isoDay(now());
			for (const p of all) {
				if (p.usage.date === date) continue;
				p.usage = { date, seconds: 0 }; // a new day
				p.session.extraToday = 0;
			}
			return all;
		},
		first
	);

	return {
		load: store.load,
		/** Writes the first profile, before anything is saved over the old files it is made from (hooks.server.ts). */
		start: () => store.update(() => {}),
		/** Changes one child's profile. False: there is no such child. */
		async change(id: string, edit: (p: Profile) => void): Promise<boolean> {
			let found = false;
			await store.update((all) => {
				const p = all.find((p) => p.id === id);
				if (p) ((found = true), edit(p));
			});
			return found;
		},
		/** One more child, with the settings of a new one. Returns the id. */
		async add(look: number, color: number): Promise<string> {
			const all = await store.update((all) => {
				const id = `k${Math.max(...all.map((p) => Number(p.id.slice(1)))) + 1}`;
				all.push(Profile.parse({ id, look, color }));
			});
			return all.at(-1)!.id;
		},
		/** False: it is the only one, or there is none. */
		async remove(id: string): Promise<boolean> {
			let found = false;
			await store.update((all) => {
				const i = all.findIndex((p) => p.id === id);
				found = i >= 0 && all.length > 1;
				if (found) all.splice(i, 1);
			});
			return found;
		}
	};
}

export const profileStore = createProfileStore(process.env.DATA_DIR ?? './data');
