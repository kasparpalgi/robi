import { describe, expect, it } from 'vitest';
import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { cellBox } from '../collide.ts';
import type { Command } from '../commands.ts';
import { cellOf, findPath } from '../path.ts';
import { playerOf } from '../players.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { hashWhole } from '../whole.ts';
import { blockAt, buildingBlock, isSolid, type World } from '../world.ts';
import { GIFT, LANDING, PLACES, SECRETS, SHIP } from './isle.ts';
import { TOP } from './sled.ts';
import { andAgain, find, give, island, there, until } from './testing.ts';
import { kept, waysOpen } from './ways.ts';

const NO = { ok: false, reason: 'kept' };
const block = (at: Vec3): Command => ({ t: 'placeBlock', at, block: buildingBlock(2, 1) });
const thing = (def: string, at: Vec3, rot: Rot = 0): Command => ({
	t: 'placeObject',
	def,
	at,
	rot,
	size: 'M',
	colors: []
});
const run = (w: World, ticks: number) => {
	for (let i = 0; i < ticks; i++) tick(w);
};
/** A wall from the ground up to y = 4, round x0..x1, z0..z1. Returns the cells that were refused to keep a way open. */
function wall(w: World, x0: number, z0: number, x1: number, z1: number, by?: string) {
	const refused: Vec3[] = [];
	for (let x = x0; x <= x1; x++)
		for (let z = z0; z <= z1; z++) {
			if (x > x0 && x < x1 && z > z0 && z < z1) continue;
			for (const y of [1, 2, 3, 4]) {
				const at: Vec3 = [x, y, z];
				if (isSolid(blockAt(w, ...at)) || kept(w, cellBox(at))) continue;
				const result = give(w, block(at), by);
				if (result.ok || result.reason === 'occupied') continue; // a snowman stands there: a wall too
				expect(result, String(at)).toEqual(NO);
				refused.push(at);
			}
		}
	return refused;
}
/** Round the big tree. */
const TREE = [10, 30, 19, 41] as const;
const reached = (w: World, to: Vec3) => {
	expect(findPath(w, LANDING, to).at(-1), String(to)).toEqual(to);
	expect(findPath(w, to, LANDING).at(-1), String(to)).toEqual(LANDING);
};

describe('the ways on the second island', () => {
	it('nothing is built or dug in the secret places, the harbour, the sledge run and at the stars', () => {
		const w = there();
		const cells: Vec3[] = [
			SECRETS.fall,
			[31, 3, 18],
			SECRETS.tree,
			[14, 3, 34], // its door
			SECRETS.bridge,
			LANDING,
			[55, 3, 25],
			[45, 3, 48],
			[8, 3, 28]
		];
		for (const at of cells) expect(give(w, block(at)), String(at)).toEqual(NO);
		for (const at of [
			[45, 2, 37],
			[14, 2, 34],
			[31, 1, 20],
			[55, 2, 30],
			[32, 2, 54]
		] as Vec3[])
			// prettier-ignore
			expect(give(w, { t: 'removeBlock', at }), String(at)).toEqual(NO);
		expect(give(w, thing('slide', [14, 3, 29]))).toEqual(NO); // its end stands in the way
		expect(give(w, { t: 'editObject', id: 'far-swing', patch: { at: [33, 3, 50] } })).toEqual(NO);
		// What stands there already may be painted, and taken away.
		expect(give(w, { t: 'editObject', id: 'far-man-1', patch: { colors: [3, 3] } }).ok).toBe(true);
		expect(give(w, { t: 'removeObject', id: 'far-man-1' }).ok).toBe(true);
	});

	it('what belongs to the island stays: the ship, the sledge, the ramp, the chest and its gift', () => {
		const w = there();
		find(w, 'fall');
		for (const id of [SHIP.id, 'sled', 'far-ramp', 'far-chest', GIFT.id]) {
			expect(give(w, { t: 'removeObject', id }), id).toEqual({ ok: false, reason: 'fixed' });
			expect(give(w, { t: 'editObject', id, patch: { rot: 1 } }).ok, id).toBe(false);
		}
	});

	// The sledge run is never built on, and goes by the bridge to the harbour, so these two have a way without any gap.
	it.each([
		['the tree', 1, ...TREE],
		['the waterfall', 1, 27, 8, 37, 25],
		['the bridge', 0, 38, 31, 52, 43],
		['the harbour', 0, 25, 48, 39, 63]
	] as const)('nobody can wall in %s: the last gap stays', (_, gaps, x0, z0, x1, z1) => {
		const w = there();
		const gap = wall(w, x0, z0, x1, z1);
		expect(gap.length).toBeGreaterThanOrEqual(gaps);
		expect(gap.length).toBeLessThan(4); // all the rest of it stands
		andAgain(w);
		for (const at of [...PLACES.map((p) => SECRETS[p]), TOP]) reached(w, at);
		for (const place of PLACES) find(w, place);
	});

	it('what is refused leaves nothing behind', () => {
		const w = there();
		const [gap] = wall(w, ...TREE);
		give(w, { t: 'undo' });
		give(w, { t: 'redo' });
		const [was, { writes }, told] = [hashWhole(w), w, w.events.length];
		expect(give(w, block(gap))).toEqual(NO);
		expect(give(w, thing('house', [gap[0], 3, gap[2]])).ok).toBe(false);
		w.writes = writes; // it only counts
		expect(hashWhole(w)).toBe(was);
		expect(w.events).toHaveLength(told);
	});

	it('↶ does not shut a way either', () => {
		const w = island();
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		there(w);
		const [gap] = wall(w, ...TREE);
		// The child opens another gap, a friend closes the first one, and then the child wants to take its own back.
		expect(give(w, { t: 'removeBlock', at: [10, 4, 35] }).ok).toBe(true);
		expect(give(w, block(gap), 'p2').ok).toBe(true);
		const blocks = w.blocks.slice();
		expect(give(w, { t: 'undo' })).toEqual(NO);
		expect(w.blocks).toEqual(blocks);
		expect(give(w, { t: 'removeBlock', at: gap }).ok || w.ask !== null).toBe(true);
	});

	it('a door counts as a way: a tap opens it', () => {
		const w = there();
		const [gap] = wall(w, ...TREE);
		expect(give(w, { t: 'removeBlock', at: [10, 3, 35] }).ok).toBe(true);
		expect(give(w, { t: 'removeBlock', at: [10, 4, 35] }).ok).toBe(true);
		expect(give(w, thing('door', [10, 3, 35], 1)).ok).toBe(true);
		expect(give(w, block(gap)).ok).toBe(true);
	});
});

describe('climbing out', () => {
	const pit: Vec3 = [20, 3, 46];
	const dig = (w: World) => {
		for (const y of [2, 1])
			expect(give(w, { t: 'removeBlock', at: [pit[0], y, pit[2]] }).ok).toBe(true);
	};

	it('whoever falls into a pit is soon on its edge', () => {
		const w = there();
		dig(w);
		p1(w).pos = [20.5, 3, 46.5];
		until(w, () => p1(w).pos[1] === 1, 20);
		until(w, () => p1(w).pos[1] === 3, 25);
		give(w, { t: 'walkTo', at: LANDING });
		until(w, () => !p1(w).path.length);
		expect(cellOf(p1(w).pos)).toEqual(LANDING);
	});

	it('also out of one as deep as the island', () => {
		const w = there();
		p1(w).pos = [20.5, 3, 46.5];
		for (const y of [2, 1, 0]) {
			give(w, { t: 'removeBlock', at: [20, y, 46] });
			run(w, 3); // it falls behind the block
		}
		run(w, 40);
		expect(p1(w).pos).toEqual([expect.any(Number), 3, expect.any(Number)]);
	});

	it('whoever walls itself in stands on its wall, or on the roof of its house', () => {
		const w = there();
		p1(w).pos = [22.5, 3, 44.5];
		wall(w, 21, 43, 23, 45);
		run(w, 25);
		expect(p1(w).pos[1]).toBeGreaterThanOrEqual(5);
		p1(w).pos = [22.5, 3, 44.5];
		expect(give(w, block([22, 5, 44])).ok).toBe(true);
		run(w, 25);
		expect(p1(w).pos).toEqual([22.5, 6, 44.5]);
	});

	it('leaves alone who stands on a tower, rides, or is in a house with a door', () => {
		const w = there();
		for (const y of [3, 4, 5]) give(w, block([22, y, 44]));
		p1(w).pos = [22.5, 6, 44.5];
		run(w, 60);
		expect(p1(w).pos).toEqual([22.5, 6, 44.5]); // it can jump down
		for (const y of [5, 4, 3]) give(w, { t: 'removeBlock', at: [22, y, 44] });
		p1(w).pos = [22.5, 3, 44.5];
		wall(w, 21, 43, 23, 45);
		for (const y of [4, 3]) give(w, { t: 'removeBlock', at: [22, y, 45] });
		expect(give(w, thing('door', [22, 3, 45])).ok).toBe(true);
		p1(w).pos = [22.5, 3, 44.5];
		run(w, 60);
		expect(p1(w).pos).toEqual([22.5, 3, 44.5]);
	});

	it('Piilu does not call away who builds', () => {
		const w = there();
		p1(w).pos = [22.5, 3, 46.5];
		for (let i = 0; i < 4; i++) {
			run(w, 15 * 20);
			expect(give(w, block([20, 3 + i, 46])).ok).toBe(true);
		}
		expect(w.voyage!.guide.to).toBeNull();
		run(w, 26 * 20);
		expect(w.voyage!.guide.to).not.toBeNull();
	});

	it('Piilu gets out too, and shows the way again', () => {
		const w = there();
		dig(w);
		const piilu = w.robots.find((r) => r.id === 'piilu')!;
		p1(w).pos = [24.5, 3, 46.5];
		piilu.pos = [20.5, 1, 46.5];
		piilu.path = [];
		until(w, () => piilu.pos[1] === 3, 30);
		until(w, () => w.voyage!.guide.to !== null);
		expect(playerOf(w, 'p1').onGround).toBe(true);
	});
});
