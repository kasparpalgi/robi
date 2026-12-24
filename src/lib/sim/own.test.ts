import { beforeEach, describe, expect, it } from 'vitest';
import { Ask as Asked } from '#lib/shared/orders.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { ASK_TICKS } from './ask.ts';
import { apply, type Command } from './commands.ts';
import { newPlayer, playerOf } from './players.ts';
import { createRng } from './rng.ts';
import { toHelp } from './robots/help.ts';
import { load, toSave } from './serialize.ts';
import { flatWorld } from './testing.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { readWhole, toWhole, become } from './whole.ts';
import { TICKS_PER_DAY, blockAt, index, type World } from './world.ts';

// Mine and yours (doc/plan/10-together.md, row 4): ↶ takes back only one's own, ✋ stops only one's own
// robots, and removing what the other one built today asks them.

let w: World;
const give = (by: string, cmd: Command) => apply(w, cmd, undefined, by);
const run = (ticks: number) => {
	for (let i = 0; i < ticks; i++) step(w, TICK_SECONDS);
};
const RED = 1;
const BLUE = 13;
const put = (by: string, at: Vec3, block = by === 'p1' ? RED : BLUE) =>
	give(by, { t: 'placeBlock', at, block });
const take = (by: string, at: Vec3) => give(by, { t: 'removeBlock', at });
const undo = (by: string) => give(by, { t: 'undo' });
const redo = (by: string) => give(by, { t: 'redo' });
const say = (by: string, yes: boolean) => give(by, { t: 'answer', yes });
const at: Vec3 = [20, 1, 20];
const here = () => blockAt(w, ...at);

beforeEach(() => {
	w = flatWorld();
	w.players.set('p2', newPlayer([42.5, 1, 32.5]));
});

describe('↶', () => {
	it('takes the newest thing of the one who taps it, and each has a history of their own', () => {
		put('p1', at);
		put('p2', [21, 1, 20]);
		expect(undo('p1').ok).toBe(true);
		expect([here(), blockAt(w, 21, 1, 20)]).toEqual([0, BLUE]);
		expect(undo('p1')).toEqual({ ok: false, reason: 'nothingToUndo' });
		put('p2', [22, 1, 20]); // the other one's new block leaves this one's ↷ alone
		expect(redo('p1').ok).toBe(true);
		expect(here()).toBe(RED);
		expect(redo('p2')).toEqual({ ok: false, reason: 'nothingToRedo' });
	});

	it('leaves what the other one has put in the same place since, also when it looks the same', () => {
		put('p1', [21, 1, 20]);
		put('p1', at);
		take('p1', at);
		put('p2', at, RED);
		expect(undo('p1').ok).toBe(true); // nothing left to put back in the newest two: the one before them
		expect([here(), blockAt(w, 21, 1, 20)]).toEqual([RED, 0]);
		expect(undo('p1')).toEqual({ ok: false, reason: 'nothingToUndo' });
		expect(here()).toBe(RED);
	});

	it('does not take away again, with ↷, what it brought back for the other one', () => {
		put('p1', at);
		take('p2', at);
		say('p1', true);
		expect(undo('p2').ok).toBe(true);
		expect(redo('p2')).toEqual({ ok: false, reason: 'nothingToRedo' });
		expect(here()).toBe(RED);
	});

	it('works again when the other one takes their change back', () => {
		put('p1', at);
		take('p2', at);
		say('p1', true);
		put('p2', at);
		undo('p2');
		undo('p2');
		expect(here()).toBe(RED);
		undo('p1');
		expect(here()).toBe(0);
	});

	it('does not put a moved object back once the other one has moved it, and moving it is not owning it', () => {
		give('p1', { t: 'placeObject', def: 'tree', at, rot: 0, size: 'M', colors: [] });
		give('p2', { t: 'editObject', id: 'o1', patch: { at: [24, 1, 24] } });
		expect(undo('p1')).toEqual({ ok: false, reason: 'nothingToUndo' });
		expect(w.objects.get('o1')?.at).toEqual([24, 1, 24]);
		expect(give('p2', { t: 'removeObject', id: 'o1' })).toEqual({ ok: false, reason: 'asking' });
	});

	it('never changes what the other one has built, in any order of building', () => {
		let consents = 0;
		let kept = 0; // ↶ or ↷ with something of the other one's on the island
		for (let seed = 0; seed < 40; seed++) {
			w = flatWorld();
			w.players.set('p2', newPlayer([42.5, 1, 32.5]));
			const rng = createRng(seed);
			const made = { p1: new Set<string>(), p2: new Set<string>() };
			const cell = (): Vec3 => [10 + rng.int(0, 2), 1 + rng.int(0, 1), 10 + rng.int(0, 2)];
			// Each in colours of their own, so it shows whose a block is.
			const places = Array.from({ length: 18 }, (_, i) => index(10 + (i % 3), 1 + Math.floor(i / 9), 10 + (Math.floor(i / 3) % 3))); // prettier-ignore
			const theirs = (who: 'p1' | 'p2') => {
				const [low, high] = who === 'p1' ? [1, 12] : [13, 24];
				const cells = places.map((i) => [i, w.blocks[i]]).filter(([, b]) => b >= low && b <= high);
				const objects = [...w.objects.values()].filter((o) => made[who].has(o.id));
				return { cells, objects };
			};
			for (let i = 0; i < 300; i++) {
				const by = rng.pick(['p1', 'p2'] as const);
				const other = by === 'p1' ? 'p2' : 'p1';
				const id = rng.pick([...w.objects.keys(), 'none']);
				const what = rng.int(0, 6);
				if (what === 0) put(by, cell(), rng.int(1, 12) + (by === 'p1' ? 0 : 12));
				if (what === 1 && take(by, cell()).ok === false && w.ask) {
					const yes = rng.chance(0.5);
					if (say(other, yes).ok && yes) consents++;
				}
				if (what === 2) {
					const placed = give(by, { t: 'placeObject', def: 'flower', at: cell(), rot: 0, size: 'M', colors: [] }); // prettier-ignore
					if (placed.ok) made[by].add((placed.undo[0] as { id: string }).id);
				}
				if (what === 3 && !give(by, { t: 'removeObject', id }).ok && w.ask)
					say(other, rng.chance(0.5));
				if (what < 4) continue;
				const before = theirs(other);
				const result = what === 6 ? redo(by) : undo(by);
				if (result.ok && (before.cells.length || before.objects.length)) kept++;
				for (const [index, block] of before.cells) expect(w.blocks[index], `seed ${seed}`).toBe(block); // prettier-ignore
				for (const o of before.objects) expect(w.objects.get(o.id), `seed ${seed}`).toBe(o);
			}
		}
		expect(consents).toBeGreaterThan(50);
		expect(kept).toBeGreaterThan(500);
	});

	it('takes back all of a robot’s build, and only for the one who ordered it', () => {
		const island = w.blocks.slice();
		const objects = w.objects.size;
		const tower = { cap: 'build', args: { blueprint: 'tower', at: [12, 1, 12] } } as const;
		expect(give('p2', { t: 'assignTask', robot: 'kopp', task: tower }).ok).toBe(true);
		run(2000);
		expect(w.robots.every((r) => r.queue.length === 0)).toBe(true);
		expect(w.blocks).not.toEqual(island);
		put('p1', at);
		undo('p1'); // its own block, and then nothing: the build is not p1's
		expect(undo('p1')).toEqual({ ok: false, reason: 'nothingToUndo' });
		expect(w.blocks).not.toEqual(island);
		expect(undo('p2').ok).toBe(true);
		expect(w.blocks).toEqual(island);
		expect(w.objects.size).toBe(objects);
	});

	it('saves a build still going on as its orderer’s, without what another one has changed', () => {
		const pool = { cap: 'build', args: { blueprint: 'pool', at: [12, 1, 12] } } as const;
		give('p2', { t: 'assignTask', robot: 'kopp', task: pool });
		for (let i = 0; i < 2000 && !w.undo.length; i++) run(1);
		run(3);
		const [first] = w.undo[0].changes as { at: Vec3 }[];
		take('p1', first.at);
		say('p2', true);
		put('p1', first.at);
		const again = load(toSave(w, ''));
		expect(again.undo).toMatchObject([{ by: 'p2' }]);
		expect(again.undo[0].changes.length).toBe(w.undo[0].changes.length - 1);
		expect(apply(again, { t: 'undo' }, undefined, 'p2').ok).toBe(true);
		expect(blockAt(again, ...first.at)).toBe(RED);
	});
});

describe('✋', () => {
	const jobs = () => w.robots.map((r) => r.queue.filter((j) => j.source === 'child').length);
	const order = () => {
		give('p1', { t: 'assignTask', robot: 'tilk', task: { cap: 'move', args: { to: [5, 1, 5] } } });
		give('p2', { t: 'assignTask', robot: 'piilu', task: { cap: 'move', args: { to: [6, 1, 6] } } });
	};

	it('stops only the robots that work for the one who taps it', () => {
		order();
		give('p2', { t: 'stopRobots' });
		expect(jobs()).toEqual([0, 1, 0]);
	});

	it('stops all of them when nobody else is there', () => {
		order();
		playerOf(w, 'p2').away = true;
		give('p1', { t: 'stopRobots' });
		expect(jobs()).toEqual([0, 0, 0]);
	});

	it('keeps each one’s half-done build for "Aita"', () => {
		const pool = (by: string, x: number) =>
			give(by, { t: 'assignTask', robot: 'kopp', task: { cap: 'build', args: { blueprint: 'pool', at: [x, 1, 8] } } }); // prettier-ignore
		const builds = () => w.robots.flatMap((r) => r.queue).filter((j) => j.cap === 'build');
		const begun = () => {
			for (let i = 0; i < 2000 && !builds()[0].step; i++) run(1);
		};
		pool('p1', 8);
		pool('p2', 40);
		begun();
		give('p1', { t: 'stopRobots' });
		expect(builds().map((j) => j.by)).toEqual(['p2']);
		begun();
		give('p2', { t: 'stopRobots' });
		expect(new Set(w.halted.map((h) => h.job.by))).toEqual(new Set([undefined, 'p2']));
		// "Aita" brings back one of the two builds, and the other one still waits.
		const task = toHelp(w, 'tilk')!;
		expect(give('p2', { t: 'assignTask', robot: 'tilk', task: { cap: 'help', args: { task } } }).ok).toBe(true); // prettier-ignore
		expect(builds().map((j) => j.by)).toEqual([undefined]);
		expect(new Set(w.halted.map((h) => h.job.by))).toEqual(new Set(['p2']));
	});
});

describe('removing what the other one has built today', () => {
	it('asks them, and ✖ leaves it', () => {
		put('p1', at);
		expect(take('p2', at)).toEqual({ ok: false, reason: 'asking' });
		expect(w.ask).toMatchObject({ from: 'p2', to: 'p1' });
		expect(say('p2', true)).toEqual({ ok: false, reason: 'notAsked' });
		expect(say('p1', false).ok).toBe(true);
		expect([here(), w.ask]).toEqual([RED, null]);
	});

	it('removes it on ✔, and the one who asked can take that back', () => {
		put('p1', at);
		take('p2', at);
		expect(say('p1', true).ok).toBe(true);
		expect(here()).toBe(0);
		undo('p2');
		expect(here()).toBe(RED);
	});

	it('takes no answer in 10 seconds as ✖', () => {
		put('p1', at);
		take('p2', at);
		run(ASK_TICKS - 1);
		expect(w.ask).not.toBeNull();
		run(1);
		expect(w.ask).toBeNull();
		expect(say('p1', true).ok).toBe(false);
		expect(here()).toBe(RED);
	});

	it('leaves alone what has changed since it was asked about', () => {
		put('p1', at);
		take('p2', at);
		undo('p1');
		put('p1', at, 2);
		say('p1', true);
		expect(here()).toBe(2);
	});

	it('asks nothing about one’s own, the island’s, an earlier day’s, or a gone player’s', () => {
		put('p2', at);
		expect(take('p2', at).ok).toBe(true);
		expect(take('p2', [20, 0, 20]).ok).toBe(true); // grass
		put('p1', at);
		w.time += TICKS_PER_DAY;
		expect(take('p2', at).ok).toBe(true);
		put('p2', at);
		w.players.delete('p2');
		expect(take('p1', at).ok).toBe(true);
		expect(take('p1', at)).toEqual({ ok: false, reason: 'noBlock' });
	});

	it('is the same on a computer that comes while the question is open, and ✔ travels as an order', () => {
		put('p1', at);
		take('p2', at);
		const other = flatWorld();
		become(other, readWhole(toWhole(w)));
		apply(other, { t: 'answer', yes: true }, undefined, 'p1');
		expect(blockAt(other, ...at)).toBe(0);
		expect(Asked.parse({ n: 1, cmd: { t: 'answer', yes: true } }).cmd.t).toBe('answer');
	});
});
