import { expect, it } from 'vitest';
import { LEVELS } from '#lib/sim/challenge.ts';
import { createHandicap } from './handicap.ts';

it('after two losses in a row one needs less, never under two, and a win takes a step back', () => {
	const two = createHandicap();
	const goals = () => [0, 1].map((lane) => LEVELS.tower[0].goal - two.goal('tower', 0, lane));
	two.won(1);
	expect(goals()).toEqual([0, 0]);
	two.won(1);
	expect(goals()).toEqual([1, 0]);
	for (let i = 0; i < 5; i++) two.won(1);
	expect(two.goal('tower', 0, 0)).toBe(2);
	const other = createHandicap();
	for (const lane of [0, 0, 1]) other.won(lane);
	expect(other.goal('tower', 0, 1)).toBe(LEVELS.tower[0].goal);
});
