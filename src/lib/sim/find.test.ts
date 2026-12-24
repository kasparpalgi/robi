import { describe, expect, it } from 'vitest';
import { apply, type Command } from './commands.ts';
import { objectBox } from './collide.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { beginIntro } from './onboarding.ts';
import { toSave } from './serialize.ts';
import { p1 } from './testing.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { toWhole } from './whole.ts';
import { drainEvents, type World } from './world.ts';

const island = () => {
	const w = createWorld(2026);
	wake(w);
	for (let i = 0; i < 40; i++) step(w, TICK_SECONDS);
	drainEvents(w);
	return w;
};
const OK = { ok: true, undo: [] };
const all = (w: World) => [JSON.stringify(toSave(w, '')), toWhole(w)];
const things = (w: World) => [...w.objects.values()].filter((o) => o.id.startsWith('find-'));

describe('"Loe ja leia" on the island', () => {
	it('puts the things around the finder, each in a place of its own, and others for the next word', () => {
		const w = island();
		expect(apply(w, { t: 'startFind' })).toEqual(OK);
		const defs = ['coop', 'carousel', 'pool', 'tree', 'bed'];
		expect(apply(w, { t: 'findThings', defs })).toEqual(OK);
		expect(things(w).map((o) => o.defId)).toEqual(defs);
		const boxes = [...w.objects.values()].map(objectBox);
		for (const { min, max } of things(w).map(objectBox)) {
			const over = boxes.filter((b) =>
				[0, 1, 2].every((i) => b.min[i] < max[i] && min[i] < b.max[i])
			);
			expect(over).toHaveLength(1); // only itself
			expect(Math.hypot(min[0] - p1(w).pos[0], min[2] - p1(w).pos[2])).toBeLessThan(16);
		}
		expect(apply(w, { t: 'findThings', defs: ['rock', 'lamp', 'car'] })).toEqual(OK);
		expect(things(w).map((o) => o.defId)).toEqual(['rock', 'lamp', 'car']);
	});

	it('the finder walks and taps, the island waits, and afterwards all of it is as it was', () => {
		const w = island();
		const before = all(w);
		apply(w, { t: 'startFind' });
		for (let word = 0; word < 6; word++) {
			apply(w, { t: 'findThings', defs: word % 2 ? [] : ['swing', 'lamp', 'car'] });
			expect(all(w)).toEqual(before); // a save in the middle has none of it
			const from = [...p1(w).pos];
			for (let i = 0; i < 20; i++) {
				apply(w, { t: 'steer', x: word % 2 ? 1 : -1, z: 0, jump: false });
				step(w, TICK_SECONDS);
			}
			expect(p1(w).pos).not.toEqual(from);
			drainEvents(w);
			if (word % 2 === 0) {
				expect(apply(w, { t: 'findTap', id: 'find-0' })).toEqual(OK);
				expect(drainEvents(w)).toEqual([{ t: 'objectTapped', id: 'find-0' }]);
				expect(p1(w).ride).toBeNull(); // the swing only moves
			}
		}
		const no = { ok: false, reason: 'finding' };
		expect(apply(w, { t: 'placeBlock', at: [30, 20, 30], block: 5 })).toEqual(no);
		expect(apply(w, { t: 'tapObject', id: 'find-0' })).toEqual(no);
		expect(apply(w, { t: 'leaveFind' })).toEqual(OK);
		expect(all(w)).toEqual(before);
		expect(w.find).toBeNull();
	});

	it('takes the place of a race, and ends at bedtime', () => {
		const w = island();
		const before = all(w);
		apply(w, { t: 'startRace', kind: 'tower', level: 0 });
		apply(w, { t: 'startFind' });
		expect([w.race, w.find?.by]).toEqual([null, 'p1']);
		expect(all(w)).toEqual(before);
		apply(w, { t: 'findThings', defs: ['car'] });
		apply(w, { t: 'bedtime' });
		expect([w.find, things(w)]).toEqual([null, []]);
	});

	it('is not for the first five minutes, and nothing is put or tapped without it', () => {
		const w = island();
		for (const cmd of [
			{ t: 'findThings', defs: ['car'] },
			{ t: 'findTap', id: 'station' }
		] as Command[])
			expect(apply(w, cmd)).toEqual({ ok: false, reason: 'notFinding' });
		apply(w, { t: 'startFind' });
		expect(apply(w, { t: 'findThings', defs: ['nothing'] })).toMatchObject({
			reason: 'unknownDef'
		});
		expect(apply(w, { t: 'findTap', id: 'find-9' })).toMatchObject({ reason: 'unknownObject' });
		apply(w, { t: 'leaveFind' });
		beginIntro(w);
		expect(apply(w, { t: 'startFind' })).toEqual({ ok: false, reason: 'notYet' });
	});
});
