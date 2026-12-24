import { describe, expect, it } from 'vitest';
import { defOf } from '#lib/sim/catalog/index.ts';
import { createRng } from '#lib/sim/rng.ts';
import { ALL_LETTERS, ROUND, canPlay, dealWords, wordOf } from './find.ts';

const deals = (...readers: Parameters<typeof dealWords>[0]) =>
	Array.from({ length: 50 }, (_, seed) => dealWords(readers, createRng(seed).next)!);

describe('the words of "Loe ja leia"', () => {
	it('a child gets short words with only the letters it knows, and a grown-up longer ones', () => {
		const letters = 'AIUKSLPV';
		for (const tasks of deals(letters, null)) {
			expect(tasks).toHaveLength(ROUND);
			for (const [n, { word }] of tasks.entries())
				if (n % 2) expect(word.length).toBeGreaterThan(6);
				else {
					expect(word.length).toBeLessThanOrEqual(6);
					expect([...word].every((l) => letters.includes(l))).toBe(true);
				}
			expect(new Set(tasks.map((t) => t.word)).size).toBe(ROUND);
		}
	});

	it('too few letters are not enough', () => {
		expect([canPlay(''), canPlay('AIU'), canPlay(ALL_LETTERS), canPlay(null)]).toEqual([
			false,
			false,
			true,
			true
		]);
		expect(dealWords([null, 'AIU'])).toBeNull();
	});

	it('the thing is among three to five, and only it begins with its letter', () => {
		for (const tasks of deals(ALL_LETTERS, ALL_LETTERS)) {
			expect(tasks.map((t) => t.things.length)).toEqual([3, 3, 4, 4, 5, 5]);
			for (const { word, def, things } of tasks) {
				expect(wordOf(defOf(def)!)).toBe(word);
				expect(new Set(things).size).toBe(things.length);
				expect(things.filter((id) => wordOf(defOf(id)!)[0] === word[0])).toEqual([def]);
				expect(things).not.toContain('rocket'); // it may still be in its chest
			}
		}
	});
});
