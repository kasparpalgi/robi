import { describe, expect, it } from 'vitest';
import { parseSave } from '#lib/shared/save.ts';
import { apply } from './commands.ts';
import { createWorld } from './island.ts';
import { letterOf } from './letters.ts';
import { load, toSave } from './serialize.ts';
import { flatSpot } from './spots.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { p1 } from './testing.ts';

const setup = () => {
	const w = createWorld(2026);
	const at = flatSpot(w, 1, 1, p1(w).pos.map(Math.floor) as Vec3)!;
	const drop = (letter: string, where = at) =>
		apply(w, { t: 'dropLetter', letter, at: where, color: 3 });
	return { w, at, drop };
};

describe('a letter block', () => {
	it('lands with its letter on, and is still there after a save', () => {
		const { w, at, drop } = setup();
		expect(drop('Õ').ok).toBe(true);
		const again = load(parseSave(JSON.parse(JSON.stringify(toSave(w, '')))));
		const block = [...again.objects.values()].find((o) => o.defId === 'letter')!;
		expect([letterOf(block), block.at, block.colors]).toEqual(['Õ', at, [3]]);
	});

	it('is the child’s: it moves, goes away, and ↶ takes it back', () => {
		const { w, at, drop } = setup();
		const id = `o${w.nextId}`;
		drop('M');
		expect(apply(w, { t: 'tapObject', id }).ok).toBe(true);
		expect(apply(w, { t: 'editObject', id, patch: { at: [at[0], at[1] + 2, at[2]] } }).ok).toBe(
			true
		);
		expect(letterOf(w.objects.get(id))).toBe('M');
		expect(apply(w, { t: 'removeObject', id }).ok).toBe(true);
		for (let i = 0; i < 3; i++) apply(w, { t: 'undo' });
		expect(w.objects.has(id)).toBe(false);
	});

	it('needs a real letter and a free cell', () => {
		const { w, at, drop } = setup();
		expect(drop('?')).toEqual({ ok: false, reason: 'badLetter' });
		expect(drop('M', [at[0], at[1] - 1, at[2]])).toEqual({ ok: false, reason: 'doesNotFit' });
		expect(w.undo).toHaveLength(0);
		expect(letterOf(undefined)).toBeNull();
	});
});
