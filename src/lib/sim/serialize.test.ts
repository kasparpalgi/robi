import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeBlocks, encodeBlocks } from './blocks.ts';
import { apply } from './commands.ts';
import { createWorld } from './island.ts';
import { hashWorld, load, toSave } from './serialize.ts';
import { GRASS, SAND, blockAt, buildingBlock, setObject } from './world.ts';
import { p1 } from './testing.ts';

const roundTrip = (json: unknown) => load(JSON.parse(JSON.stringify(json)));

describe('blocks', () => {
	it('run-length encodes and decodes, also runs longer than 255', () => {
		const blocks = new Uint8Array(1000);
		blocks.fill(GRASS, 10, 700);
		blocks[999] = SAND;
		expect(decodeBlocks(encodeBlocks(blocks), 1000)).toEqual(blocks);
	});

	it('refuses data that does not fill the grid exactly, or holds an unknown block', () => {
		const text = encodeBlocks(new Uint8Array(10));
		expect(() => decodeBlocks(text, 11)).toThrow();
		expect(() => decodeBlocks(text, 9)).toThrow();
		expect(() => decodeBlocks(new Uint8Array([10, 200]).toBase64(), 10)).toThrow();
		expect(() => decodeBlocks(new Uint8Array([10]).toBase64(), 10)).toThrow();
	});
});

describe('save and load', () => {
	it('round-trips a world with blocks, objects and the player', () => {
		const w = createWorld(2026, { createdAt: '2026-12-20T08:00:00.000Z' });
		apply(w, { t: 'placeBlock', at: [32, 3, 36], block: buildingBlock(3, 1) });
		const [tree] = w.objects.values();
		setObject(w, tree.id, { ...tree, buildId: 'b1', state: { shaken: true, apples: 2 } });
		w.time += 1234;
		p1(w).pos = [30.25, 3, 31.75];
		p1(w).avatar = { look: 4, color: 7 };
		const save = toSave(w, '2026-12-20T09:00:00.000Z');
		const loaded = roundTrip(save);
		expect(toSave(loaded, save.savedAt)).toEqual(save);
		expect(hashWorld(loaded)).toBe(hashWorld(w));
		expect(loaded.undo).toEqual([]);
		// New objects after a load get new ids.
		const placed = apply(loaded, {
			t: 'placeObject',
			def: 'tree',
			at: [33, 3, 36],
			rot: 0,
			size: 'S',
			colors: []
		});
		expect(placed.ok).toBe(true);
		expect(loaded.objects.size).toBe(w.objects.size + 1);
	});

	it('loads a v1 file: its player becomes the first of the players', () => {
		const json = JSON.parse(readFileSync('tests/fixtures/world-v1.json', 'utf8'));
		const w = load(json);
		expect(w.id).toBe('fixture');
		expect(w.seed).toBe(7);
		expect(blockAt(w, 0, 0, 0)).toBe(SAND);
		expect(blockAt(w, 7, 1, 7)).toBe(GRASS);
		expect(blockAt(w, 5, 2, 5)).toBe(buildingBlock(3, 1));
		expect(w.objects.get('o2')).toMatchObject({
			rot: 1,
			size: 'L',
			buildId: 'b1',
			state: { shaken: true }
		});
		expect(w.nextId).toBe(3);
		expect(p1(w).pos).toEqual([4.5, 2, 4.5]);
		expect(p1(w).avatar).toEqual({ look: 2, color: 5 });
		const { robots, treasures, intro, builds, halted, album, isle, ...rest } = toSave(
			w,
			json.savedAt
		);
		const { player, ...same } = json;
		expect(rest).toEqual({ ...same, version: 2, players: [{ id: 'p1', ...player, hat: 0 }] });
		expect(album).toEqual({ friends: [], stars: 0, rounds: 0, things: [] }); // no adventure yet (quest/)
		expect(isle).toBeNull(); // nothing is built on the second island (voyage/)
		expect(treasures).toEqual([]); // hidden when the island wakes (life.ts)
		expect(builds).toEqual([]);
		expect(halted).toEqual([]);
		expect(intro).toBeNull(); // an older world has played without it
		expect(robots.map((r) => [r.id, r.queue])).toEqual([
			['kopp', []],
			['tilk', []],
			['piilu', []]
		]); // a save from before the robots gets them at home
	});

	it('refuses what is not a world save', () => {
		const good = toSave(createWorld(1), '');
		for (const bad of [
			null,
			{ ...good, version: 3 },
			{ ...good, version: 1 }, // has no `player`
			{ ...good, players: [] },
			{ ...good, version: 0 },
			{ ...good, objects: undefined },
			{ ...good, clock: { day: 0, minute: 0 } },
			{ ...good, size: [32, 32, 32] },
			{ ...good, blocks: encodeBlocks(new Uint8Array(10)) }
		])
			expect(() => roundTrip(bad)).toThrow();
	});
});
