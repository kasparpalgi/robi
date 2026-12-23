import { describe, expect, it } from 'vitest';
import { bank } from '#lib/i18n/bank.ts';
import { hearOrder } from '#lib/sim/robots/hear.ts';
import { createRng } from '#lib/sim/rng.ts';
import { LETTERS, answer, isLearnt, isoDay, pick, type Learning } from './learning.ts';
import { ABC, WORDS, canType, canWrite, known, pickWord } from './writing.ts';

const DAY = '2026-12-23';
const letters = (right: number, box = 2): Learning =>
	Object.fromEntries(LETTERS.map((l) => [l, { box, due: DAY, seen: right, right }]));

describe('the words', () => {
	it('have a name that can be said, and each becomes an order or an object', () => {
		expect(Object.keys(WORDS)).toEqual(expect.arrayContaining(['TORN', 'MAJA', 'PUU', 'KIVI']));
		for (const [word, { say, def }] of Object.entries(WORDS)) {
			expect(bank[say].text.toUpperCase()).toBe(word);
			expect(def ?? hearOrder(word), word).toBeTruthy();
		}
		expect([...ABC].sort()).toEqual([...LETTERS].sort());
	});
});

describe('when writing begins', () => {
	it('waits for every letter to be found twice, and a slip later does not take it away', () => {
		const all = letters(2);
		expect(canWrite({ ...all, Ü: { ...all.Ü, right: 1 } })).toBe(false);
		expect(known({ ...all, Ü: { ...all.Ü, right: 1 } })).toHaveLength(22);
		expect(canWrite(all)).toBe(true);
		expect(canWrite({ ...all, Ü: answer(all.Ü, false, DAY) })).toBe(true);
	});
	it('leaves the real keyboard for later', () => {
		expect(canType(letters(3))).toBe(false);
		expect(canType(letters(4))).toBe(true);
	});
});

describe('the word that is asked', () => {
	it('misses one letter the first time, the one the child knows least, among six', () => {
		const all = letters(4, 4);
		for (const l of 'KIUTS') all[l].box = 3; // one of them is in every short word
		const q = pickWord(all, DAY)!;
		expect(q.slots.filter((l) => !l)).toHaveLength(1);
		const gap = q.word![q.slots.indexOf('')];
		expect('KIUTS').toContain(gap);
		expect(q.keys).toHaveLength(6);
		expect(q.keys).toContain(gap);
	});
	it('is written whole once its letter was right', () => {
		const all = { ...letters(2), PUU: { box: 1 as const, due: DAY, seen: 1, right: 1 } };
		expect(pickWord(all, DAY)).toMatchObject({ word: 'PUU', slots: ['', '', ''], keys: ABC });
	});
	it('is not in a chest, not the last one, and not learnt already', () => {
		const all = letters(2);
		const first = pickWord(all, DAY)!.word!;
		expect(pickWord(all, DAY, { last: first })!.word).not.toBe(first);
		all[first] = { box: 4, due: DAY, seen: 4, right: 4 };
		expect(pickWord(all, DAY)!.word).not.toBe(first);
		for (let i = 0; i < 100; i++) {
			const q = pickWord(all, DAY, { locked: ['trampoline'] });
			if (!q) return;
			expect(q.word).not.toBe('BATUUT');
			all[q.word!] = { box: 4, due: DAY, seen: 4, right: 4 };
		}
		throw new Error('the words never end');
	});

	it('is made of letters the child has met, all the way from the first letter to the last word', () => {
		const random = createRng(7).next;
		const all: Learning = {};
		let words = 0;
		for (let d = 0; d < 200; d++) {
			const today = isoDay(new Date(Date.parse(DAY) + d * 86_400_000));
			for (let n = 0; n < 5; n++) {
				const letter = pick(all, today, '', random)?.letter;
				if (letter) all[letter] = answer(all[letter], random() < 0.8, today);
				const word = pickWord(all, today, { random })?.word;
				if (!word) continue;
				words++;
				for (const l of word) expect(all[l]?.right, `${l} in ${word}`).toBeGreaterThanOrEqual(2);
				all[word] = answer(all[word], random() < 0.8, today);
			}
		}
		expect(words).toBeGreaterThan(50);
		expect(isLearnt(all, 'PUU')).toBe(true);
	});
});
