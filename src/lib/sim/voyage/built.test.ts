import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import type { Command } from '../commands.ts';
import { hashWorld, load, toSave } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { become, hashWhole, readWhole, toWhole } from '../whole.ts';
import { AIR, blockAt, buildingBlock, emptyWorld, hourOf, type World } from '../world.ts';
import { packIsle } from './built.ts';
import { LEAVE, START, andAgain, give, home, island, landed, there, until } from './testing.ts';

const RED = buildingBlock(0, 0);
const wall: Vec3 = [22, 3, 46];
const block = (at: Vec3): Command => ({ t: 'placeBlock', at, block: RED });
const thing = (def: string, at: Vec3): Command => ({
	t: 'placeObject',
	def,
	at,
	rot: 0,
	size: 'M',
	colors: []
});
const ok = (w: World, cmd: Command, by?: string) =>
	expect(give(w, cmd, by)).toMatchObject({ ok: true });
/** The save of home alone. */
const atHome = (w: World) => JSON.stringify({ ...toSave(w, ''), isle: null });
/** A block, a lamp, a hole, and the island's own things moved, painted and taken away. */
function build(w: World) {
	ok(w, block(wall));
	ok(w, thing('lamp', [20, 3, 46]));
	ok(w, { t: 'removeBlock', at: [18, 2, 46] });
	ok(w, { t: 'editObject', id: 'far-swing', patch: { colors: [1, 1] } });
	ok(w, { t: 'editObject', id: 'far-man-1', patch: { at: [21, 3, 50] } });
	ok(w, { t: 'removeObject', id: 'far-tree-12-47' });
}
function expectBuilt(w: World) {
	expect(blockAt(w, ...wall)).toBe(RED);
	expect(blockAt(w, 18, 2, 46)).toBe(AIR);
	expect([...w.objects.values()].filter((o) => o.defId === 'lamp').map((o) => o.at)).toEqual([
		[20, 3, 46]
	]);
	expect(w.objects.get('far-swing')?.colors).toEqual([1, 1]);
	expect(w.objects.get('far-man-1')?.at).toEqual([21, 3, 50]);
	expect(w.objects.has('far-tree-12-47')).toBe(false);
}

describe('building on the second island', () => {
	it.each([1, 7, 2026])('is there on the next voyage, and home %i is exactly as it was', (seed) => {
		const w = island(seed);
		const [was, saved, blocks, time] = [hashWorld(w), atHome(w), w.blocks.slice(), w.time];
		there(w);
		expect(blockAt(w, ...wall)).toBe(AIR);
		build(w);
		expectBuilt(w);
		expect(atHome(w)).toBe(saved); // a save in the middle has home as it is
		give(w, LEAVE);
		home(w);
		expect(w.blocks).toEqual(blocks);
		expect(w.time).toBe(time);
		expect(atHome(w)).toBe(saved);
		expect(hashWorld({ ...w, isle: null })).toBe(was);

		there(w);
		expectBuilt(w);
		expect(w.voyage!.found).toEqual([]); // but the secret places are secret again
		expect(w.objects.get('far-chest')?.state).toBeUndefined();
	});

	it('is in the save, also when the page is closed there', () => {
		const w = there();
		build(w);
		const open = JSON.parse(JSON.stringify(toSave(w, '')));
		const again = load(open);
		expect(again.voyage).toBeNull(); // at home
		expect(atHome(again)).toBe(atHome(w));
		there(again);
		expectBuilt(again);
		// A new thing at home does not get the id of one that is there.
		give(again, LEAVE);
		home(again);
		const lamp = again.isle!.objects.find((o) => o.defId === 'lamp')!;
		const [x, y, z] = p1(again).pos.map(Math.floor);
		ok(again, thing('flower', [x + 2, y, z]));
		expect(again.objects.has(lamp.id)).toBe(false);
	});

	it('takes little room in a save, and none when nobody has built there', () => {
		const w = there();
		give(w, { t: 'tapObject', id: 'far-swing' });
		for (const place of ['bridge', 'tree', 'fall'] as const) w.voyage!.found.push(place);
		expect(packIsle(w)).toBeNull();
		ok(w, block(wall));
		expect(JSON.stringify(packIsle(w)).length).toBeLessThan(1600);
		ok(w, { t: 'undo' });
		expect(packIsle(w)).toBeNull(); // it is all as it was made
	});

	it('refuses a save whose second island is damaged, as one whose home is', () => {
		const w = there();
		build(w);
		const save = toSave(w, '');
		expect(() => load({ ...save, isle: { ...save.isle, blocks: 'AAAA' } })).toThrow();
		const { isle: _isle, ...older } = save;
		expect(load(older).isle).toBeNull(); // from before one could build there
	});

	it('↶ is for one island at a time', () => {
		const w = island();
		const [x, y, z] = p1(w).pos.map(Math.floor);
		const near: Vec3 = [x + 2, y, z];
		ok(w, block(near));
		there(w);
		expect(give(w, { t: 'undo' })).toEqual({ ok: false, reason: 'nothingToUndo' });
		ok(w, block(wall));
		ok(w, { t: 'undo' });
		expect(blockAt(w, ...wall)).toBe(AIR);
		ok(w, { t: 'redo' });
		give(w, LEAVE);
		home(w);
		expect(blockAt(w, ...near)).toBe(RED);
		ok(w, { t: 'undo' });
		expect(blockAt(w, ...near)).toBe(AIR);
		expect(give(w, { t: 'undo' })).toEqual({ ok: false, reason: 'nothingToUndo' });
		expect(blockAt(there(w), ...wall)).toBe(RED);
	});

	it('asks before one takes away what another has built there, and not on the next voyage', () => {
		const w = island();
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		there(w);
		ok(w, block(wall), 'p2');
		expect(give(w, { t: 'removeBlock', at: wall })).toEqual({ ok: false, reason: 'asking' });
		expect(w.ask).toMatchObject({ from: 'p1', to: 'p2' });
		ok(w, { t: 'answer', yes: false }, 'p2');
		expect(blockAt(w, ...wall)).toBe(RED);
		give(w, { t: 'removeBlock', at: wall });
		until(w, () => w.ask === null, 300); // no answer is no
		expect(blockAt(w, ...wall)).toBe(RED);
		give(w, { t: 'removeBlock', at: wall });
		ok(w, { t: 'answer', yes: true }, 'p2');
		expect(blockAt(w, ...wall)).toBe(AIR);
		ok(w, block(wall), 'p2');
		andAgain(w);
		ok(w, { t: 'removeBlock', at: wall });
	});

	it('nobody builds from the ship at sea, and the robots get no work there', () => {
		const w = island();
		give(w, START);
		const no = { ok: false, reason: 'playing' };
		for (const cmd of [block(wall), { t: 'undo' }, { t: 'sled' }] as Command[])
			expect(give(w, cmd)).toEqual(no);
		landed(w);
		const task = { cap: 'build', args: { template: 'tower', at: wall } } as const;
		expect(give(w, { t: 'assignTask', robot: 'kopp', task })).toEqual(no);
		give(w, LEAVE);
		expect(give(w, block(wall))).toEqual(no);
	});

	it('a nap there does not turn the clock of home, and carrots that were watered are ripe the next time', () => {
		const w = there();
		const [time, hour] = [w.time, hourOf(w)];
		p1(w).pos = [22.5, 3, 46.5];
		ok(w, thing('bed', [22, 3, 43]));
		ok(w, thing('carrots', [18, 3, 48]));
		const [bed, carrots] = [...w.objects.keys()].slice(-2);
		ok(w, { t: 'tapObject', id: bed });
		expect(p1(w).ride?.kind).toBe('nap');
		expect([w.time, hourOf(w)]).toEqual([time, hour]);
		for (let i = 0; i < 2; i++) ok(w, { t: 'tapObject', id: carrots });
		expect(w.objects.get(carrots)?.state?.stage).toBe(2);
		andAgain(w);
		expect(w.objects.get(carrots)?.state?.stage).toBe(3);
	});

	it('one can drive there, the car stays where it was left, and home has no trace of it', () => {
		const w = island();
		const saved = atHome(w);
		const animals = JSON.stringify(w.animals);
		there(w);
		p1(w).pos = [22.5, 3, 46.5];
		ok(w, thing('car', [20, 3, 46]));
		const id = [...w.objects.keys()].at(-1)!;
		ok(w, { t: 'tapObject', id });
		ok(w, { t: 'walkTo', at: [20, 3, 34] });
		until(w, () => !p1(w).path.length);
		const { at } = w.objects.get(id)!;
		expect(at[2]).toBeLessThan(38);
		give(w, LEAVE);
		expect(w.trips).toEqual([]);
		expect(p1(w).seat).toBeNull();
		home(w);
		expect(atHome(w)).toBe(saved);
		expect(JSON.stringify(w.animals)).toBe(animals);
		expect(there(w).objects.get(id)?.at).toEqual(at);
	});

	it('goes whole to another page in the middle, and both keep the same', () => {
		const w = there();
		build(w);
		const other = emptyWorld(0);
		become(other, readWhole(JSON.parse(JSON.stringify(toWhole(w)))));
		expect(hashWhole(other)).toBe(hashWhole(w));
		for (const one of [w, other]) {
			ok(one, block([23, 3, 46]));
			ok(one, { t: 'undo' });
			andAgain(one);
			expectBuilt(one);
		}
		expect(other.isle).toEqual(w.isle);
		expect(hashWhole(other)).toBe(hashWhole(w));
	});
});
