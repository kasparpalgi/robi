import { describe, expect, it } from 'vitest';
import { apply, UNDO_LIMIT, type Command } from './commands.ts';
import { toSave } from './serialize.ts';
import { flatWorld, p1 } from './testing.ts';
import { AIR, WATER, blockAt, buildingBlock, drainEvents, index, type World } from './world.ts';

const snap = (w: World) => JSON.stringify(toSave(w, ''));
const red = buildingBlock(0, 0);
const tree = (at: [number, number, number]): Command => ({
	t: 'placeObject',
	def: 'tree',
	at,
	rot: 0,
	size: 'M',
	colors: [2]
});

describe('apply: each command and its undo', () => {
	it('places and removes blocks, and undo puts back exactly what was there', () => {
		const w = flatWorld();
		w.blocks[index(10, 1, 10)] = WATER; // a pond
		const states = [snap(w)];
		for (const cmd of [
			{ t: 'placeBlock', at: [5, 1, 5], block: red },
			{ t: 'placeBlock', at: [10, 1, 10], block: red }, // into the pond
			{ t: 'removeBlock', at: [6, 0, 6] }
		] as Command[]) {
			expect(apply(w, cmd)).toMatchObject({ ok: true });
			states.push(snap(w));
		}
		expect(blockAt(w, 10, 1, 10)).toBe(red);
		expect(blockAt(w, 6, 0, 6)).toBe(AIR);
		for (let i = states.length - 2; i >= 0; i--) {
			expect(apply(w, { t: 'undo' })).toEqual({ ok: true, undo: [] });
			expect(snap(w)).toBe(states[i]);
		}
		expect(blockAt(w, 10, 1, 10)).toBe(WATER);
		for (let i = 1; i < states.length; i++) {
			expect(apply(w, { t: 'redo' }).ok).toBe(true);
			expect(snap(w)).toBe(states[i]);
		}
	});

	it('places, edits and removes objects, and undo restores each one with its id', () => {
		const w = flatWorld();
		const states = [snap(w)];
		const placed = apply(w, tree([4, 1, 4]));
		expect(placed).toMatchObject({ ok: true, undo: [{ id: 'o1', obj: null }] });
		states.push(snap(w));
		for (const cmd of [
			{ t: 'editObject', id: 'o1', patch: { at: [8, 1, 4], rot: 1, size: 'L', colors: [5] } },
			{ t: 'removeObject', id: 'o1' }
		] as Command[]) {
			expect(apply(w, cmd).ok).toBe(true);
			states.push(snap(w));
		}
		expect(w.objects.size).toBe(0);
		for (let i = states.length - 2; i >= 0; i--) {
			apply(w, { t: 'undo' });
			expect(snap(w)).toBe(states[i]);
		}
		apply(w, { t: 'redo' });
		expect(w.objects.get('o1')?.at).toEqual([4, 1, 4]);
		expect(apply(w, tree([20, 1, 20]))).toMatchObject({ ok: true }); // ids are never reused
		expect([...w.objects.keys()]).toEqual(['o1', 'o2']);
	});

	it('keeps one undo entry for all the commands of one group', () => {
		const w = flatWorld();
		const before = snap(w);
		for (let x = 0; x < 5; x++) apply(w, { t: 'placeBlock', at: [x, 1, 0], block: red }, 'build-1');
		apply(w, { t: 'placeBlock', at: [0, 2, 0], block: red }, 'build-1'); // on top of the first
		apply(w, tree([3, 1, 3]), 'build-1');
		expect(w.undo).toHaveLength(1);
		const built = snap(w);
		apply(w, { t: 'placeBlock', at: [9, 1, 9], block: red }); // the child's own block
		expect(w.undo).toHaveLength(2);
		apply(w, { t: 'undo' });
		apply(w, { t: 'undo' });
		expect(snap(w)).toBe(before);
		apply(w, { t: 'redo' });
		expect(snap(w)).toBe(built);
	});

	it('remembers the last 100 entries, and a new command clears redo', () => {
		const w = flatWorld();
		for (let i = 0; i < UNDO_LIMIT + 5; i++)
			apply(w, { t: 'placeBlock', at: [i % 64, 1 + Math.floor(i / 64), 40], block: red });
		expect(w.undo).toHaveLength(UNDO_LIMIT);
		for (let i = 0; i < UNDO_LIMIT; i++) expect(apply(w, { t: 'undo' }).ok).toBe(true);
		expect(apply(w, { t: 'undo' })).toEqual({ ok: false, reason: 'nothingToUndo' });
		expect(blockAt(w, 4, 1, 40)).toBe(red); // the oldest five stay
		expect(blockAt(w, 5, 1, 40)).toBe(AIR);
		apply(w, { t: 'placeBlock', at: [0, 5, 0], block: red });
		expect(apply(w, { t: 'redo' })).toEqual({ ok: false, reason: 'nothingToRedo' });
	});

	it('taps and walks without an undo entry, and reports what changed', () => {
		const w = flatWorld();
		apply(w, tree([4, 1, 4]));
		apply(w, { t: 'editObject', id: 'o1', patch: { rot: 2 } });
		apply(w, { t: 'placeBlock', at: [5, 1, 5], block: red });
		apply(w, { t: 'removeObject', id: 'o1' });
		apply(w, { t: 'undo' });
		expect(apply(w, { t: 'tapObject', id: 'o1' })).toEqual({ ok: true, undo: [] });
		expect(apply(w, { t: 'walkTo', at: [40, 1, 32] })).toEqual({ ok: true, undo: [] });
		expect(p1(w).target).toEqual([40, 1, 32]);
		expect(w.undo).toHaveLength(3); // after one undo of four
		expect(drainEvents(w).map((e) => e.t)).toEqual([
			'objectPlaced',
			'objectChanged',
			'blockChanged',
			'objectRemoved',
			'objectPlaced',
			'objectTapped'
		]);
		expect(w.events).toEqual([]);
	});
});
