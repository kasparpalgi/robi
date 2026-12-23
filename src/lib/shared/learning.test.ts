import { describe, expect, it } from 'vitest';
import { LETTERS, answer, isLearnt, pick, rows, type Learning } from './learning.ts';

const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
/** A random() that is the same every time. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A child who plays five questions a day and is right as often as `skill`. */
function play(days: number, skill: number, seen: (all: Learning, today: string) => void) {
	const all: Learning = {};
	const random = dice(7);
	for (let d = 0, last = ''; d < days; d++)
		for (let i = 0; i < 5; i++) {
			seen(all, day(d));
			const q = pick(all, day(d), last, random);
			if (!q) break;
			last = q.letter;
			all[last] = answer(all[last], random() < skill, day(d));
		}
	return all;
}

describe('the record of a letter', () => {
	it('is learnt after four right answers on due days, and never asked again', () => {
		const all: Learning = {};
		const asked: number[] = [];
		for (let d = 0; d < 400; d++)
			for (let i = 0; i < 5; i++) {
				const q = pick(all, day(d));
				if (!q) break;
				if (q.letter === 'A') asked.push(d);
				all[q.letter] = answer(all[q.letter], true, day(d));
			}
		expect(asked).toEqual([0, 1, 4, 11]); // after 1, 3 and 7 days
		expect(rows(all)).toEqual({ learnt: LETTERS, now: [], notYet: [] });
		expect(pick(all, day(9999))).toBeNull();
	});

	it('does not move on for a right answer before its day', () => {
		const once = answer(undefined, true, day(0));
		expect(once).toEqual({ box: 1, due: day(1), seen: 1, right: 1 });
		expect(answer(once, true, day(0))).toEqual({ ...once, seen: 2, right: 2 });
	});

	it('goes one box back for a wrong answer, and never below the first', () => {
		const two = { box: 2, due: day(5), seen: 2, right: 2 };
		expect(answer(two, false, day(5))).toEqual({ box: 1, due: day(6), seen: 3, right: 2 });
		expect(answer(undefined, false, day(5))).toEqual({ box: 0, due: day(5), seen: 1, right: 0 });
	});
});

describe('the next question', () => {
	it('starts with the first letters, and has three different ones', () => {
		const q = pick({}, day(0))!;
		expect(q.letter).toBe('A');
		expect([...q.options].sort()).toEqual(['A', 'I', 'U']);
	});

	it('starts no letter while three are new', () => {
		for (const skill of [1, 0.8, 0.5, 0]) {
			let met: string[] = [];
			play(200, skill, (all) => {
				const now = LETTERS.filter((l) => all[l]);
				const fresh = now.filter((l) => !met.includes(l));
				const others = now.filter((l) => met.includes(l) && all[l].box < 2);
				if (fresh.length) expect(others.length).toBeLessThan(3);
				met = now;
			});
			if (skill) expect(met).toEqual(LETTERS);
			else expect(met.length).toBeLessThanOrEqual(3);
		}
	});

	it('never puts letters that look or sound alike side by side', () => {
		const pairs = new Set<string>();
		const random = dice(3);
		const note = (all: Learning, today: string) => {
			const q = pick(all, today, '', random);
			if (!q) return;
			expect(new Set(q.options).size).toBe(3);
			expect(q.options).toContain(q.letter);
			for (const a of q.options) for (const b of q.options) if (a < b) pairs.add(a + b);
		};
		for (const skill of [1, 0.8, 0.5]) play(300, skill, note);
		expect(pairs.size).toBeGreaterThan(100);
		for (const pair of ['BD', 'DT', 'BP', 'GK', 'ÕÖ', 'OÖ', 'OÕ', 'AÄ', 'UÜ', 'MN'])
			expect(pairs.has(pair) || pairs.has([...pair].reverse().join('')), pair).toBe(false);
	});

	it('shows a letter among ones the child knows, as soon as there are two', () => {
		const known = { box: 3, due: day(50), seen: 3, right: 3 };
		const all: Learning = { S: known, L: known, A: { ...known, box: 4 } };
		const q = pick(all, day(0))!;
		expect(q.letter).toBe('I');
		for (const l of q.options) expect(['I', 'S', 'L', 'A']).toContain(l);
	});

	it('does not ask the same letter twice in a row while there is another', () => {
		const all: Learning = { A: answer(undefined, false, day(0)) };
		expect(pick(all, day(0), 'A')!.letter).toBe('I');
		expect(pick(all, day(0), 'I')!.letter).toBe('A');
	});

	it('knows which letters are learnt', () => {
		const all = play(100, 1, () => {});
		expect([isLearnt(all, 'A'), isLearnt({}, 'A'), isLearnt(all, 'Ž')]).toEqual([
			true,
			false,
			false
		]);
	});
});
