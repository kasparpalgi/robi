import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { apply, type Command } from './commands.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { cellOf, findPath } from './path.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { chestOf, locked } from './treasure.ts';
import { TICKS_PER_HOUR, drainEvents, setObject, type World } from './world.ts';
import { p1 } from './testing.ts';

const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	drainEvents(w);
	return w;
};
const place = (def: string, at: Vec3): Command => ({
	t: 'placeObject',
	def,
	at,
	rot: 0,
	size: 'M',
	colors: []
});

/** Plays Piilu's morning; the child follows, or not. Returns what was said. */
function morning(w: World, follow: boolean) {
	const said: string[] = [];
	const piilu = w.robots.find((r) => r.id === 'piilu')!;
	while (w.time < 13 * TICKS_PER_HOUR) {
		const leads = piilu.queue[0]?.args.treasure && piilu.queue[0].step >= 2;
		if (follow && leads && w.time % 10 === 0) apply(w, { t: 'walkTo', at: cellOf(piilu.pos) });
		step(w, TICK_SECONDS);
		for (const e of drainEvents(w)) {
			if (e.t !== 'robotSays') continue;
			said.push(e.line);
			if (e.line === 'piilu.openChest')
				expect(cellOf(piilu.pos)[1]).toBe(chestOf(w, 'trampoline')!.at[1]); // beside it, not on top
			if (follow && e.line === 'piilu.openChest')
				expect(apply(w, { t: 'tapObject', id: 'chest-trampoline' }).ok).toBe(true);
		}
	}
	return said;
}

describe('treasures', () => {
	it.each([1, 7, 99, 2026, 31337])('island %i hides three chests that can be walked to', (seed) => {
		const w = island(seed);
		expect(w.treasures.map((t) => [t.id, t.found])).toEqual([
			['trampoline', false],
			['balloon', false],
			['rocket', false]
		]);
		for (const t of w.treasures) {
			expect(chestOf(w, t.id)!.at).toEqual(t.at);
			const end = findPath(w, cellOf(p1(w).pos), t.at).at(-1)!;
			expect(Math.hypot(end[0] - t.at[0], end[2] - t.at[2]), t.id).toBeLessThan(2);
			expect(Math.abs(end[1] - t.at[1]), t.id).toBeLessThanOrEqual(1);
		}
	});

	it('Piilu fetches the child, leads the way to a chest, and opening it unlocks what is inside', () => {
		const w = island();
		expect(apply(w, place('trampoline', [30, 3, 20]))).toEqual({ ok: false, reason: 'locked' });
		const said = morning(w, true);
		const story = ['piilu.found', 'piilu.openChest', 'piilu.trampoline'];
		expect(said.filter((l) => story.includes(l))).toEqual(story);
		expect(locked(w, 'trampoline')).toBe(false);
		expect(locked(w, 'rocket')).toBe(true);
		expect(apply(w, place('trampoline', [30, 3, 20])).ok).toBe(true);
		expect(w.ai.memory.piilu).toEqual([
			{ day: 1, kind: 'found', what: 'trampoline', near: 'beach', with: 'child' }
		]);
	});

	it('Piilu gives up when the child stays away, and does not ask again that day', () => {
		const said = morning(island(), false);
		expect(said.filter((l) => l === 'piilu.found')).toHaveLength(1);
		expect(said.filter((l) => l === 'piilu.followMe')).toHaveLength(1);
		expect(said).not.toContain('piilu.openChest');
	});

	it('a chest opens from close by only, and cannot be moved or removed while it is shut', () => {
		const w = island();
		const id = 'chest-balloon';
		const at = chestOf(w, 'balloon')!.at;
		expect(apply(w, { t: 'tapObject', id })).toEqual({ ok: false, reason: 'tooFar' });
		expect(apply(w, { t: 'removeObject', id })).toEqual({ ok: false, reason: 'fixed' });
		expect(apply(w, { t: 'editObject', id, patch: { rot: 1 } })).toEqual({
			ok: false,
			reason: 'fixed'
		});
		expect(apply(w, { t: 'removeObject', id: 'station' })).toEqual({ ok: false, reason: 'fixed' });
		expect(apply(w, place('chest', [30, 3, 20]))).toEqual({ ok: false, reason: 'unknownDef' });
		p1(w).pos = [at[0] + 1.5, at[1], at[2] + 0.5];
		expect(apply(w, { t: 'tapObject', id }).ok).toBe(true);
		expect(apply(w, { t: 'tapObject', id }).ok).toBe(true); // again: nothing more in it
		expect(w.ai.memory.piilu).toHaveLength(1);
		expect(apply(w, { t: 'removeObject', id }).ok).toBe(true);
		expect(locked(w, 'balloon')).toBe(false);
	});

	it('an older world keeps an object it already has', () => {
		const w = createWorld(2026);
		apply(w, place('rocket', [30, 3, 20]));
		wake(w);
		expect(locked(w, 'rocket')).toBe(false);
		expect(chestOf(w, 'rocket')).toBeUndefined();
		expect(locked(w, 'balloon')).toBe(true);
	});

	it('finds another spot when the cave has been filled in', () => {
		const w = createWorld(2026);
		const probe = island();
		const at = chestOf(probe, 'rocket')!.at;
		setObject(w, 'x', { id: 'x', defId: 'rock', at, rot: 0, size: 'M', colors: [] });
		wake(w);
		expect(chestOf(w, 'rocket')!.at).not.toEqual(at);
	});
});
