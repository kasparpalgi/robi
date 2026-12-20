import { describe, expect, it } from 'vitest';
import { apply, type Command } from './commands.ts';
import { createWorld } from './island.ts';
import { hashWorld, toSave } from './serialize.ts';
import { flatWorld } from './testing.ts';
import { step } from './tick.ts';
import { WATER, buildingBlock, drainEvents, index, type World } from './world.ts';

const snap = (w: World) => JSON.stringify(toSave(w, ''));
const red = buildingBlock(0, 0);
const tree = (at: [number, number, number]): Extract<Command, { t: 'placeObject' }> => ({
	t: 'placeObject',
	def: 'tree',
	at,
	rot: 0,
	size: 'M',
	colors: [2]
});

describe('apply: commands that break the rules', () => {
	const w = flatWorld();
	w.blocks[index(10, 1, 10)] = WATER;
	apply(w, tree([4, 1, 4]));
	apply(w, { t: 'placeBlock', at: [6, 1, 4], block: red });
	const bad: [Command, string][] = [
		[{ t: 'placeBlock', at: [64, 1, 0], block: red }, 'outOfBounds'],
		[{ t: 'placeBlock', at: [0, -1, 0], block: red }, 'outOfBounds'],
		[{ t: 'placeBlock', at: [1.5, 1, 0], block: red }, 'outOfBounds'],
		[{ t: 'placeBlock', at: [0, 1, 0], block: 0 }, 'badBlock'],
		[{ t: 'placeBlock', at: [0, 1, 0], block: 99 }, 'badBlock'],
		[{ t: 'placeBlock', at: [0, 0, 0], block: red }, 'occupied'],
		[{ t: 'placeBlock', at: [4, 2, 4], block: red }, 'occupied'], // inside the tree
		[{ t: 'removeBlock', at: [0, 1, 0] }, 'noBlock'],
		[{ t: 'removeBlock', at: [0, 32, 0] }, 'outOfBounds'],
		[{ ...tree([20, 1, 20]), def: 'rocket' } as Command, 'unknownDef'],
		[{ ...tree([20, 1, 20]), def: 'constructor' } as Command, 'unknownDef'],
		[{ ...tree([20, 1, 20]), size: 'XL' } as unknown as Command, 'badObject'],
		[{ ...tree([20, 1, 20]), rot: 5 } as unknown as Command, 'badObject'],
		[{ ...tree([20, 1, 20]), colors: [12] }, 'badObject'],
		[{ ...tree([20, 1, 20]), colors: [1, 2] }, 'badObject'],
		[tree([-1, 1, 20]), 'outOfBounds'],
		[tree([20, 0, 20]), 'doesNotFit'], // in the ground
		[tree([4, 1, 4]), 'doesNotFit'], // on the other tree
		[tree([20, 30, 20]), 'doesNotFit'], // sticks out of the top
		[{ t: 'editObject', id: 'o9', patch: { rot: 1 } }, 'unknownObject'],
		[{ t: 'editObject', id: 'o1', patch: { at: [6, 1, 4] } }, 'doesNotFit'],
		[{ t: 'removeObject', id: 'o9' }, 'unknownObject'],
		[{ t: 'tapObject', id: 'o9' }, 'unknownObject'],
		[{ t: 'walkTo', at: [0, 0, 99] }, 'outOfBounds'],
		[{ t: 'steer', x: Infinity, z: 0, jump: false }, 'badSteer'],
		[{ t: 'steer', x: 0, z: NaN, jump: false }, 'badSteer'],
		[{ t: 'steer', x: 0, z: 0, jump: 'yes' as unknown as boolean }, 'badSteer'],
		[{ t: 'redo' }, 'nothingToRedo']
	];

	it.each(bad)('%j is refused (%s) and changes nothing', (cmd, reason) => {
		const before = snap(w);
		const entries = w.undo.length;
		drainEvents(w);
		expect(apply(w, cmd)).toEqual({ ok: false, reason });
		expect(snap(w)).toBe(before);
		expect(w.undo).toHaveLength(entries);
		expect(w.events).toEqual([]);
		expect(w.player.target).toBeNull();
	});

	it('refuses undo with nothing to undo', () => {
		expect(apply(flatWorld(), { t: 'undo' })).toEqual({ ok: false, reason: 'nothingToUndo' });
	});
});

describe('determinism', () => {
	const commands: Command[] = [
		{ t: 'placeBlock', at: [32, 3, 36], block: red },
		{ t: 'placeBlock', at: [32, 4, 36], block: buildingBlock(5, 2) },
		{ t: 'removeBlock', at: [33, 2, 33] },
		tree([29, 3, 36]),
		{ t: 'editObject', id: 'o100', patch: { rot: 1 } }, // may or may not exist: either way, the same
		{ t: 'undo' },
		{ t: 'redo' },
		{ t: 'walkTo', at: [36, 3, 30] }
	];
	const play = (seed: number) => {
		const w = createWorld(seed);
		const results = commands.map((cmd) => apply(w, cmd).ok);
		for (let i = 0; i < 180; i++) step(w, 1 / 60);
		return { hash: hashWorld(w), results };
	};

	it('gives the same world hash for the same seed and the same commands', () => {
		expect(play(2026).results).toEqual([true, true, true, true, false, true, true, true]);
		expect(play(2026)).toEqual(play(2026));
		expect(play(2026).hash).not.toBe(play(7).hash);
	});
});
