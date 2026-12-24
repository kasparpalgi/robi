import { describe, expect, it } from 'vitest';
import { LETTERS, type Learning } from './learning.ts';
import { pickSlip } from './slip.ts';
import { WORDS } from './writing.ts';

const at = (letters: string, box: number): Learning =>
	Object.fromEntries(
		[...letters].map((l) => [l, { box, due: '2026-01-01', seen: 5, right: 5 }] as const)
	);

describe("Piilu's mistake", () => {
	it('is never about a letter the child has not learnt, in any of its letters', () => {
		for (let n = 0; n <= LETTERS.length; n++) {
			const learnt = LETTERS.slice(0, n).join('');
			const rest = LETTERS.slice(n).join('');
			const all = { ...at(rest, 3), ...at(learnt, 4) }; // the others are nearly learnt
			for (let i = 0; i < 100; i++) {
				const q = pickSlip(all);
				if (!q) continue;
				for (const l of [q.letter, q.slip.wrong, ...q.options]) expect(learnt).toContain(l);
			}
		}
	});

	it('does not come before there are letters to choose from', () => {
		expect(pickSlip({})).toBeNull();
		expect(pickSlip(at('AI', 4))).toBeNull();
		expect(pickSlip(at(LETTERS.join(''), 3))).toBeNull();
	});

	it('puts one wrong letter in a word, and the right one is among three', () => {
		for (let i = 0; i < 300; i++) {
			const { letter, options, slip } = pickSlip(at(LETTERS.join(''), 4))!;
			expect(WORDS).toHaveProperty(slip.word);
			expect(slip.word[slip.at]).toBe(letter);
			expect(slip.wrong).not.toBe(letter);
			expect(new Set(options).size).toBe(3);
			expect(options).toEqual(expect.arrayContaining([letter, slip.wrong]));
			if (letter === 'M') expect(slip.wrong).toBe('N'); // "See on M!", with an N
		}
	});

	it('is not in the same word twice in a row, nor about what is still in a chest', () => {
		const all = at(LETTERS.join(''), 4);
		const { word } = pickSlip(all, { random: () => 0.5 })!.slip;
		expect(pickSlip(all, { random: () => 0.5, last: word })!.slip.word).not.toBe(word);
		const locked = Object.values(WORDS).flatMap((w) => w.def ?? []);
		for (let i = 0; i < 50; i++)
			expect(WORDS[pickSlip(all, { locked })!.slip.word].def).toBeUndefined();
	});
});
