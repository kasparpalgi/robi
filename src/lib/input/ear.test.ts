import { expect, it } from 'vitest';
import { createEar } from './ear.ts';

/** Plays [loudness, seconds] pieces to an ear, a reading every 50 ms. */
function play(...pieces: [level: number, seconds: number][]) {
	const ear = createEar();
	let ms = 0;
	for (const [level, seconds] of pieces)
		for (const end = ms + seconds * 1000; ms < end; ms += 50)
			if (ear.hear(level, ms)) return { started: ear.started, over: ms };
	return { started: ear.started, over: null };
}

it('waits for the child, and stops when they have finished', () => {
	const { started, over } = play([0.001, 6], [0.1, 2], [0.001, 5]);
	expect(started).toBe(6000);
	expect(over).toBeGreaterThan(9000);
	expect(over).toBeLessThan(10_000);
});

it('a pause between two words does not end it', () => {
	expect(play([0.001, 1], [0.1, 0.5], [0.001, 1.2], [0.1, 1]).over).toBeNull();
});

it('a click or a noisy room is not speech', () => {
	expect(play([0.001, 1], [0.3, 0.1], [0.001, 2]).started).toBeNull();
	expect(play([0.015, 5]).started).toBeNull();
	expect(play([0.015, 2], [0.1, 1], [0.015, 3])).toMatchObject({ started: 2000 });
});

it('gives up when nobody speaks, and ends speech that never stops', () => {
	expect(play([0.001, 30])).toEqual({ started: null, over: 20_050 });
	expect(play([0.1, 30])).toEqual({ started: 0, over: 7050 });
});
