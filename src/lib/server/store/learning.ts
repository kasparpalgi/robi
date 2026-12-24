import { z } from 'zod';
import { Learning, answer, isoDay } from '#lib/shared/learning.ts';
import { FIRST } from '#lib/shared/profile.ts';
import { createJsonStore } from './json.ts';

/** A file from before task 037 has the letters of one child, without an id. */
const isOld = (raw: object) =>
	Object.values(raw).some((v) => v && typeof v === 'object' && 'box' in v);
const All = z.preprocess(
	(raw) => (raw && typeof raw === 'object' && isOld(raw) ? { [FIRST]: raw } : raw),
	z.record(z.string(), Learning)
);

/** `data/learning.json`: which letters each child has learnt, by the id of the profile. */
export function createLearningStore(dir: string, now: () => Date = () => new Date()) {
	const store = createJsonStore(dir, 'learning.json', (raw) => All.parse(raw));
	return {
		load: async (who: string): Promise<Learning> => (await store.load())[who] ?? {},
		answer: (who: string, letter: string, right: boolean) =>
			store.update((all) => {
				const own = (all[who] ??= {});
				own[letter] = answer(own[letter], right, isoDay(now()));
			}),
		forget: (who: string) => store.update((all) => void delete all[who])
	};
}

export const learningStore = createLearningStore(process.env.DATA_DIR ?? './data');
