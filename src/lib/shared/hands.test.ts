import { describe, expect, it } from 'vitest';
import { GOAL, HANDS, createDuel, winnerOf, type Thrown } from './hands.ts';

const duel = () => {
	const heard: [Thrown[], Thrown[]] = [[], []];
	return { heard, ...createDuel([(m) => heard[0].push(m), (m) => heard[1].push(m)]) };
};

describe('rock, paper, scissors', () => {
	it('each hand beats one, loses to one and ties with itself', () => {
		for (const hand of HANDS)
			expect(new Set(HANDS.map((other) => winnerOf([hand, other])))).toEqual(new Set([null, 0, 1]));
		expect(winnerOf(['rock', 'scissors'])).toBe(0);
		expect(winnerOf(['paper', 'rock'])).toBe(0);
		expect(winnerOf(['scissors', 'paper'])).toBe(0);
	});

	it('tells nobody anything until both have chosen, and then each its own hand first', () => {
		const { choose, heard } = duel();
		choose(1, 0, 'rock');
		choose(1, 0, 'paper'); // the first choice stays
		expect(heard).toEqual([[], []]);
		choose(0, 0, 'paper');
		expect(heard).toEqual([
			[{ t: 'thrown', n: 0, hands: ['paper', 'rock'], wins: [1, 0] }],
			[{ t: 'thrown', n: 0, hands: ['rock', 'paper'], wins: [0, 1] }]
		]);
	});

	it('goes on until one has won three times: a tie does not count, nor a hand for another throw', () => {
		const { choose, heard } = duel();
		expect(choose(0, 1, 'rock')).toBe(false); // not yet
		for (let n = 0; n < 4; n++) {
			choose(0, n, 'rock');
			expect(choose(1, n, 'rock')).toBe(false);
		}
		for (let n = 4; n < 4 + GOAL; n++) {
			choose(0, n, 'rock');
			expect(choose(1, n, 'paper')).toBe(n === 3 + GOAL);
		}
		expect(heard[0].at(-1)!.wins).toEqual([0, GOAL]);
		expect(choose(0, 7, 'rock')).toBe(false);
		choose(1, 7, 'rock');
		expect(heard[0]).toHaveLength(4 + GOAL); // it is over
	});
});
