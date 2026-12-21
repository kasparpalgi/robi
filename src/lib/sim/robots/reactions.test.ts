import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { DUSK, TICKS_PER_HOUR, drainEvents, type World } from '../world.ts';

const living = () => {
	const w = flatWorld();
	w.living = true;
	w.chatAt = Infinity; // no small talk, so that every line heard here is a reaction
	return w;
};
const put = (w: World, def: string, at: Vec3) =>
	expect(apply(w, { t: 'placeObject', def, at, rot: 0, size: 'M', colors: [] }).ok).toBe(true);
function hear(w: World, seconds: number) {
	const said: string[] = [];
	for (let i = 0; i < seconds * 20; i++) {
		step(w, TICK_SECONDS);
		for (const e of drainEvents(w)) if (e.t === 'robotSays') said.push(e.line);
	}
	return said;
}

describe('reactions', () => {
	it('a robot walks over to a new object and says a fitting line', () => {
		const w = living();
		put(w, 'flower', [33, 1, 28]);
		expect(hear(w, 10)).toEqual(['tilk.seeFlower']);
	});

	it('come at most once a minute', () => {
		const w = living();
		const said: string[] = [];
		const at: number[] = [];
		for (let i = 0; i < 26; i++) {
			put(w, 'rock', [20 + i, 1, 40]);
			for (const line of hear(w, 5)) {
				said.push(line);
				at.push(w.reactAt);
			}
		}
		expect(said.length).toBeGreaterThanOrEqual(2);
		expect(said.length).toBeLessThanOrEqual(3); // in 130 seconds
		at.slice(1).forEach((t, i) => expect(t - at[i]).toBeGreaterThanOrEqual(1200));
	});

	it('never come in calm mode, from further than 12 blocks, or at night', () => {
		const calm = living();
		calm.calm = true;
		put(calm, 'flower', [33, 1, 28]);
		expect(hear(calm, 20)).toEqual([]);

		const far = living();
		put(far, 'flower', [2, 1, 2]);
		expect(far.reactAt).toBe(-Infinity);

		const night = living();
		night.time = DUSK * TICKS_PER_HOUR + 1;
		put(night, 'flower', [33, 1, 28]);
		expect(night.reactAt).toBe(-Infinity);
	});

	it('another robot admires a build for the child, and Kopp remembers it', () => {
		const w = living();
		const task = { cap: 'build', args: { blueprint: 'tower', at: [36, 1, 24] } };
		expect(apply(w, { t: 'assignTask', robot: 'kopp', task }).ok).toBe(true);
		expect(hear(w, 60)).toContain('piilu.seeSomething');
		expect(w.ai.memory.kopp).toContainEqual({
			day: 1,
			kind: 'built',
			what: 'tower',
			near: expect.any(String),
			with: 'child'
		});
	});

	it('a robot busy for the child does not leave its work', () => {
		const w = living();
		for (const r of ['kopp', 'tilk', 'piilu'])
			apply(w, { t: 'assignTask', robot: r, task: { cap: 'move', args: { to: [32, 1, 5] } } });
		put(w, 'flower', [33, 1, 28]);
		expect(w.reactAt).toBe(-Infinity);
	});
});
