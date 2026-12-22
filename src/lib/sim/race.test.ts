import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { LEVELS } from './challenge.ts';
import { apply } from './commands.ts';
import { DEPTH, WIDTH, findCourse, laneOf } from './course.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { beginIntro } from './onboarding.ts';
import { cellOf } from './path.ts';
import { goalOf } from './race.ts';
import { load, toSave } from './serialize.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { blockAt, buildingBlock, drainEvents, type World } from './world.ts';

const island = () => {
	const w = createWorld(2026);
	wake(w);
	for (let i = 0; i < 40; i++) step(w, TICK_SECONDS); // the avatar stands, and the robots are at work
	drainEvents(w);
	return w;
};
/** Everything a save holds, except how the races went. */
const saved = (w: World) => JSON.stringify({ ...toSave(w, ''), challenge: null });
const start = (w: World, level = 0) => {
	w.challenge.won = Math.max(w.challenge.won, level);
	expect(apply(w, { t: 'startRace', level })).toEqual({ ok: true, undo: [] });
};
const said = (w: World) => drainEvents(w).flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));

type Player = (w: World, t: number) => void;

/** Holds the keys towards its goal, and jumps at the step. `slow`: ticks it thinks at every turn. */
function keys(slow: number, jumps = true): Player {
	let had = false;
	let turned = 0;
	return (w, t) => {
		const race = w.race!;
		const { has } = race.sides[0];
		if (has !== had) [had, turned] = [has, t];
		const [x, y, z] = w.player.pos;
		const [gx, , gz] = goalOf(race, 0);
		const d = Math.hypot(gx - x, gz - z);
		const go = t - turned >= slow;
		const wall = blockAt(w, Math.floor(x), Math.floor(y), Math.floor(z + Math.sign(gz - z) * 0.9));
		const jump = jumps && go && wall !== 0 && d > 2;
		apply(w, { t: 'steer', x: go ? (gx - x) / d : 0, z: go ? (gz - z) / d : 0, jump });
	};
}

/** Only taps: on top of the pile or in front of the tower, every `every` ticks. */
const taps =
	(every: number): Player =>
	(w, t) => {
		if (t % every) return;
		const [x, y, z] = cellOf(goalOf(w.race!, 0));
		apply(w, { t: 'walkTo', at: w.race!.sides[0].has ? [x, y, z + 1] : [x, y + 1, z] });
	};
const idle: Player = () => {};

/** Plays until there is a winner. Returns it, and how many seconds the running took. */
function play(w: World, player: Player) {
	let t = 0;
	while (w.race!.step === 'count') step(w, TICK_SECONDS);
	for (; w.race!.step === 'run'; t++) {
		expect(t).toBeLessThan(20 * 600);
		player(w, t);
		step(w, TICK_SECONDS);
	}
	return { won: w.race!.winner === 0, seconds: t / 20 };
}
const leave = (w: World) => apply(w, { t: 'leaveRace' });

describe('a race against Kopp', () => {
	it('counts down before anyone may run', () => {
		const w = island();
		start(w);
		const from = [...w.player.pos];
		const left: number[] = [];
		while (w.race!.step === 'count') {
			apply(w, { t: 'steer', x: 0, z: -1, jump: false });
			step(w, TICK_SECONDS);
			left.push(...drainEvents(w).flatMap((e) => (e.t === 'raceCount' ? [e.left] : [])));
			if (w.race!.step === 'count') expect(w.player.pos[2]).toBe(from[2]);
		}
		expect(left).toEqual([3, 2, 1, 0]);
	});

	it.each([
		['the keys', keys(0)],
		['only taps', taps(10)]
	])('is won with %s, and the island is as it was', (_, player) => {
		const w = island();
		const before = saved(w);
		start(w);
		expect(saved(w)).toBe(before); // a save in the middle has no race in it
		expect(play(w, player).won).toBe(true);
		expect(w.objects.get('race-flag')?.at[1]).toBe(w.race!.at[1] + LEVELS[0].height);
		expect(said(w)).toContain('kopp.raceWon');
		expect(w.challenge).toMatchObject({ won: 1, losses: 0 });
		for (let i = 0; w.race; i++) {
			expect(i).toBeLessThan(200); // the towers go away by themselves
			step(w, TICK_SECONDS);
		}
		expect(saved(w)).toBe(before);
		expect(w.objects.has('race-flag')).toBe(false);
	});

	it('is lost by a child who does nothing, with a kind word, and starts again at once', () => {
		const w = island();
		const before = saved(w);
		start(w);
		expect(play(w, idle).won).toBe(false);
		expect(said(w)).toContain('kopp.raceLost');
		start(w); // 🔁
		expect(w.race).toMatchObject({ step: 'count', winner: null, level: 0 });
		expect(w.race!.sides.map((s) => s.done)).toEqual([0, 0]);
		leave(w);
		expect(saved(w)).toBe(before);
		expect(w.challenge.won).toBe(0);
	});

	it('cannot be won without jumping: the step stops the avatar', () => {
		const w = island();
		start(w);
		expect(play(w, keys(0, false)).won).toBe(false);
	});

	it('a tap runs up to the step, and the next one jumps over it', () => {
		const w = island();
		start(w);
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		const { tower } = laneOf(w.race!.at, 0);
		const tap = () => {
			apply(w, { t: 'walkTo', at: [tower[0], tower[1], tower[2] + 1] });
			for (let i = 0; i < 60; i++) step(w, TICK_SECONDS);
			return w.player.pos[2] - w.race!.at[2];
		};
		w.player.pos = [tower[0] + 0.5, tower[1], w.race!.at[2] + 9.5]; // three cells from the step
		expect(tap()).toBeGreaterThan(7);
		expect(tap()).toBeLessThan(3);
	});
});

describe('how hard it is', () => {
	// The best a runner can do, someone who thinks half a second at every turn, and a small child.
	const [perfect, quick, small] = [0, 10, 50];

	it('⭐ is won by a slow child', () => {
		const w = island();
		start(w, 0);
		expect(play(w, keys(small)).won).toBe(true);
	});

	it('⭐⭐ needs some skill', () => {
		const run = (slow: number) => {
			const w = island();
			start(w, 1);
			return play(w, keys(slow)).won;
		};
		expect([quick, small].map(run)).toEqual([true, false]);
	});

	it('⭐⭐⭐ can be won, but not by someone who is only quick', () => {
		const run = (slow: number) => {
			const w = island();
			start(w, 2);
			return play(w, keys(slow)).won;
		};
		expect([perfect, quick].map(run)).toEqual([true, false]);
	});

	it('a win opens the next stars, one at a time', () => {
		const w = island();
		expect(apply(w, { t: 'startRace', level: 1 })).toEqual({ ok: false, reason: 'notOpen' });
		for (const level of [-1, 3, 0.5, NaN])
			expect(apply(w, { t: 'startRace', level }).ok).toBe(false);
		expect(w.race).toBeNull();
		apply(w, { t: 'startRace', level: 0 });
		play(w, keys(0));
		expect(apply(w, { t: 'startRace', level: 2 }).ok).toBe(false);
		expect(apply(w, { t: 'startRace', level: 1 }).ok).toBe(true);
		expect(w.challenge.level).toBe(1); // the last choice is remembered
	});

	it('gets easier after two losses in a row, until the child wins, and then a step harder again', () => {
		const w = island();
		const speeds: number[] = [];
		const race = (player: Player) => {
			start(w, 1);
			speeds.push(w.race!.speed);
			return play(w, player).won;
		};
		const same = keys(50); // a small child, who plays the same way every time
		let losses = 0;
		while (!race(same)) expect(++losses).toBeLessThan(12);
		expect(losses).toBeGreaterThanOrEqual(2);
		expect(speeds[1]).toBe(speeds[0]); // one loss changes nothing
		for (let i = 2; i < speeds.length; i++) expect(speeds[i]).toBeLessThan(speeds[i - 1]);
		race(idle);
		expect(speeds.at(-1)).toBeCloseTo(speeds.at(-3)!, 10); // one small step back up
		expect(w.challenge.ease[0]).toBe(0); // the other stars stay as they were
		expect(load(JSON.parse(JSON.stringify(toSave(w, '')))).challenge).toEqual(w.challenge);
	});
});

describe('leaving in the middle', () => {
	/** An island with a build on every free spot, so that the race has to stand on top of some. */
	const full = () => {
		const w = island();
		for (let x = 4; x < 60; x += 3)
			for (let z = 4; z < 60; z += 3)
				apply(w, { t: 'placeBlock', at: [x, 4, z], block: buildingBlock(x % 12, 1) });
		apply(w, { t: 'assignTask', robot: 'tilk', task: { cap: 'move', args: { to: [20, 3, 20] } } });
		for (let i = 0; i < 30; i++) step(w, TICK_SECONDS);
		drainEvents(w);
		return w;
	};
	const halfway = (w: World) => {
		start(w);
		const player = keys(0);
		for (let t = 0; t < 200; t++) {
			if (w.race!.step === 'run') player(w, t);
			step(w, TICK_SECONDS);
		}
		expect(w.race!.sides[0].done).toBeGreaterThan(0);
	};

	it('✖ puts every block and object of a full island back, and everyone where they were', () => {
		const w = full();
		const before = saved(w);
		const undo = w.undo.length;
		const [blocks, order] = [w.blocks.slice(), [...w.objects.keys()]];
		const robots = structuredClone(w.robots);
		halfway(w);
		const under = [...Array(WIDTH * DEPTH).keys()].filter((i) => {
			const [x, y, z] = w.race!.at;
			return blocks[x + (i % WIDTH) + 64 * (z + Math.floor(i / WIDTH) + 64 * Math.max(y, 4))];
		});
		expect(under.length).toBeGreaterThan(0); // it did stand on something
		expect(saved(w)).toBe(before);
		drainEvents(w);
		expect(leave(w).ok).toBe(true);
		expect(saved(w)).toBe(before);
		expect([...w.objects.keys()]).toEqual(order);
		expect(w.robots).toEqual(robots); // and on with what they were doing
		expect(w.undo).toHaveLength(undo);
		expect(drainEvents(w).some((e) => e.t === 'blockChanged')).toBe(true); // it is drawn again
		expect(w.challenge.losses).toBe(0); // leaving is not losing
	});

	it('a reload in the middle has the island without the race', () => {
		const w = full();
		const before = saved(w);
		halfway(w);
		const again = load(JSON.parse(JSON.stringify(toSave(w, ''))));
		expect(again.race).toBeNull();
		expect(saved(again)).toBe(before);
	});

	it('the end of the session puts it back, and the robots go home', () => {
		const w = island();
		const blocks = w.blocks.slice();
		halfway(w);
		apply(w, { t: 'bedtime' });
		expect(w.race).toBeNull();
		expect(w.blocks).toEqual(blocks);
		expect(w.robots.every((r) => r.queue[0]?.cap === 'move')).toBe(true);
	});
});

describe('the island during a race', () => {
	it('waits: no command changes it, and the clock stands still', () => {
		const w = island();
		const at: Vec3 = [30, 6, 30];
		apply(w, { t: 'placeBlock', at, block: 5 });
		start(w);
		const time = w.time;
		for (const cmd of [
			{ t: 'undo' },
			{ t: 'redo' },
			{ t: 'removeBlock', at },
			{ t: 'placeBlock', at: [31, 6, 30], block: 5 },
			{ t: 'stopRobots' },
			{ t: 'assignTask', robot: 'tilk', task: { cap: 'move', args: { to: at } } }
		] as const)
			expect(apply(w, cmd as Parameters<typeof apply>[1])).toEqual({ ok: false, reason: 'racing' });
		for (let i = 0; i < 100; i++) step(w, TICK_SECONDS);
		expect(w.time).toBe(time);
		leave(w);
		expect(apply(w, { t: 'undo' }).ok).toBe(true);
		expect(blockAt(w, ...at)).toBe(0);
	});

	it('waits for the first five minutes to be over', () => {
		const w = island();
		beginIntro(w);
		expect(apply(w, { t: 'startRace', level: 0 })).toEqual({ ok: false, reason: 'notYet' });
	});

	it('the course is near the avatar and clear of what was built, when there is room', () => {
		for (const seed of [1, 7, 2026, 99, 12345]) {
			const w = createWorld(seed);
			wake(w);
			const [x, y, z] = findCourse(w);
			expect(Math.hypot(x + WIDTH / 2 - 32, z + DEPTH / 2 - 32), `seed ${seed}`).toBeLessThan(25);
			expect(y).toBe(3); // the meadow
		}
	});
});
