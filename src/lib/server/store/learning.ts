import { Learning, answer, isoDay } from '#lib/shared/learning.ts';
import { createJsonStore } from './json.ts';

/** `data/learning.json`: which letters the child has learnt. */
export function createLearningStore(dir: string, now: () => Date = () => new Date()) {
	const store = createJsonStore(dir, 'learning.json', (raw) => Learning.parse(raw));
	return {
		load: store.load,
		answer: (letter: string, right: boolean) =>
			store.update((all) => void (all[letter] = answer(all[letter], right, isoDay(now()))))
	};
}

export const learningStore = createLearningStore(process.env.DATA_DIR ?? './data');
