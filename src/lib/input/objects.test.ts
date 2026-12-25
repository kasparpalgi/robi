import { describe, expect, it } from 'vitest';
import type { ObjectInstance } from '#lib/shared/save.ts';
import { catalog } from '#lib/sim/catalog/index.ts';
import { apply } from '#lib/sim/commands.ts';
import { flatWorld } from '#lib/sim/testing.ts';
import { setObject } from '#lib/sim/world.ts';
import {
	anchor,
	approach,
	copyCommand,
	moveCommand,
	placeCommand,
	recolorCommand,
	resizeCommand,
	rotateCommand
} from './objects.ts';

const put = (defId: string, at: [number, number, number] = [10, 1, 10], extra = {}) => {
	const w = flatWorld();
	const obj: ObjectInstance = { id: 'o1', defId, at, rot: 0, size: 'M', colors: [], ...extra };
	setObject(w, 'o1', obj);
	w.nextId = 2;
	return { w, obj };
};

describe('placing', () => {
	it('puts the middle of the footprint on the tapped cell', () => {
		expect(anchor(catalog.pool, 0, [10, 1, 10])).toEqual([9, 1, 9]);
		expect(anchor(catalog.slide, 0, [10, 1, 10])).toEqual([10, 1, 9]);
		expect(anchor(catalog.slide, 1, [10, 1, 10])).toEqual([9, 1, 10]);
		expect(anchor(catalog.tree, 0, [10, 1, 10])).toEqual([10, 1, 10]);
	});

	it('every object can be placed with its own colours', () => {
		for (const def of Object.values(catalog).filter((d) => !d.hidden)) {
			const w = flatWorld();
			w.album.things = ['snowman']; // locked until the child finds it (sim/voyage/)
			expect(apply(w, placeCommand(def, anchor(def, 0, [30, 1, 30]))).ok, def.id).toBe(true);
			expect(w.objects.get('o1')!.colors).toEqual(def.colors);
		}
	});
});

describe('the buttons around an object', () => {
	it('moves, and refuses a spot that is taken', () => {
		const { w } = put('tree');
		setObject(w, 'o2', { id: 'o2', defId: 'tree', at: [14, 1, 10], rot: 0, size: 'M', colors: [] });
		expect(apply(w, moveCommand('o1', [12, 1, 12])).ok).toBe(true);
		expect(w.objects.get('o1')!.at).toEqual([12, 1, 12]);
		expect(apply(w, moveCommand('o1', [14, 1, 10]))).toEqual({ ok: false, reason: 'doesNotFit' });
	});

	it('turns a quarter at a time, round the middle, and four turns come home', () => {
		const { w, obj } = put('slide', [10, 1, 10]);
		const turn = () => apply(w, rotateCommand(w, w.objects.get('o1')!));
		expect(turn().ok).toBe(true);
		expect(w.objects.get('o1')).toMatchObject({ rot: 1, at: [9, 1, 11] }); // 1×3 became 3×1 about the same middle
		for (let i = 0; i < 3; i++) turn();
		expect(w.objects.get('o1')).toMatchObject({ rot: 0, at: obj.at });
	});

	it('turns on its corner when there is no room to turn round the middle, and not at all with no room', () => {
		const { w } = put('slide', [10, 1, 10]);
		for (const [i, x, z] of [
			[2, 9, 11],
			[3, 12, 10]
		])
			setObject(w, `o${i}`, {
				id: `o${i}`,
				defId: 'rock',
				at: [x, 1, z],
				rot: 0,
				size: 'M',
				colors: []
			});
		expect(apply(w, rotateCommand(w, w.objects.get('o1')!)).ok).toBe(false);
	});

	it('cycles the colours of every slot through the 12', () => {
		const { w, obj } = put('car');
		expect(recolorCommand(obj, catalog.car).patch.colors).toEqual([1, 7]);
		const { w: w2 } = put('car', [10, 1, 10], { colors: [11, 11] });
		expect(recolorCommand(w2.objects.get('o1')!, catalog.car).patch.colors).toEqual([0, 0]);
		apply(w, recolorCommand(obj, catalog.car));
		expect(w.objects.get('o1')!.colors).toEqual([1, 7]);
	});

	it('cycles S, M, L for objects that can be resized, and nothing for the rest', () => {
		const { w, obj } = put('tree');
		const seen: string[] = [];
		for (let i = 0; i < 3; i++) {
			apply(w, resizeCommand(w.objects.get('o1')!, catalog.tree)!);
			seen.push(w.objects.get('o1')!.size);
		}
		expect(seen).toEqual(['L', 'S', 'M']);
		expect(resizeCommand({ ...obj, defId: 'car' }, catalog.car)).toBeNull();
	});

	it('copies next to the original, on the ground, and the copy can be undone', () => {
		const { w } = put('car', [10, 1, 10], { colors: [3, 4], size: 'M' });
		const cmd = copyCommand(w, w.objects.get('o1')!)!;
		expect(apply(w, cmd).ok).toBe(true);
		expect(w.objects.get('o2')).toMatchObject({ defId: 'car', at: [11, 1, 10], colors: [3, 4] });
		expect(apply(w, { t: 'undo' }).ok).toBe(true);
		expect(w.objects.has('o2')).toBe(false);
	});

	it('copies a tree stuck at the edge to the other side, and gives up when boxed in', () => {
		const { w } = put('tree', [63, 1, 10]);
		expect(copyCommand(w, w.objects.get('o1')!)).toMatchObject({ at: [62, 1, 10] });
		const { w: w2 } = put('tree', [0, 1, 0]);
		for (const [i, [x, z]] of [
			[1, 0],
			[0, 1],
			[1, 1]
		].entries())
			setObject(w2, `x${i}`, {
				id: `x${i}`,
				defId: 'tree',
				at: [x, 1, z],
				rot: 0,
				size: 'M',
				colors: []
			});
		expect(copyCommand(w2, w2.objects.get('o1')!)).toBeNull();
	});

	it('does not copy the open or closed state', () => {
		const { w } = put('door', [10, 1, 10], { state: { on: true } });
		apply(w, copyCommand(w, w.objects.get('o1')!)!);
		expect(w.objects.get('o2')!.state).toBeUndefined();
	});

	it('walks to the base of an object', () => {
		const { obj } = put('pool', [10, 1, 10]);
		expect(approach(obj)).toEqual([11, 1, 11]);
	});
});
