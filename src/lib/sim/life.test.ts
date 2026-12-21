import { describe, expect, it } from 'vitest';
import { apply } from './commands.ts';
import { stageOf } from './farm.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { placesOf } from './places.ts';
import { padOf } from './robots/walk.ts';
import { hashWorld, load, toSave } from './serialize.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { TICKS_PER_HOUR, dayOf, drainEvents, hourOf, type Robot, type World } from './world.ts';

const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	drainEvents(w);
	return w;
};
/** Runs until an hour of a day. `each` sees the world after every tick. */
function until(w: World, day: number, hour: number, each: (w: World) => void = () => {}) {
	const end = ((day - 1) * 24 + hour) * TICKS_PER_HOUR;
	while (w.time < end) {
		step(w, TICK_SECONDS);
		each(w);
	}
}
const robot = (w: World, id: string) => w.robots.find((r) => r.id === id)!;
const near = (r: Robot, at: readonly number[], d: number) =>
	Math.hypot(r.pos[0] - at[0] - 0.5, r.pos[2] - at[2] - 0.5) <= d;
const bed = (w: World) => [...w.objects.values()].find((o) => o.defId === 'carrots')!;

describe('a day on the island', () => {
	it('is spent by each robot in its own way, and ends at the charging station', () => {
		const w = island();
		const [kopp, tilk, piilu] = [new Set<string>(), new Set<string>(), new Set<string>()];
		const places = placesOf(w);
		until(w, 1, 20, () => {
			for (const [id, jobs] of [
				['kopp', kopp],
				['tilk', tilk],
				['piilu', piilu]
			] as const) {
				const job = robot(w, id).queue[0];
				if (job) jobs.add(job.cap);
			}
			for (const [name, at] of Object.entries(places))
				if (near(robot(w, 'piilu'), at, 2)) piilu.add(name);
		});
		expect([...kopp]).toEqual(expect.arrayContaining(['build', 'talk'])); // its own project, and a look at it
		expect([...tilk]).toEqual(expect.arrayContaining(['plant', 'water']));
		expect(piilu.size).toBeGreaterThan(4); // exploring, bringing blocks, and at least two places
		until(w, 1, 21);
		for (const r of w.robots) {
			expect(near(r, padOf(w, r.id), 0.1), r.id).toBe(true);
			expect(r.activity).toBe('charging');
		}
		const asleep = w.robots.map((r) => [...r.pos]);
		until(w, 2, 5.9);
		expect(w.robots.map((r) => r.pos)).toEqual(asleep);
		until(w, 2, 7);
		expect(w.robots.some((r) => r.activity !== 'charging')).toBe(true);
	}, 20_000); // a day and a half, step by step

	it('is the same every time, and goes on after a reload', () => {
		const [a, b] = [island(7), island(7)];
		until(a, 1, 11);
		until(b, 1, 11);
		expect(hashWorld(a)).toBe(hashWorld(b));
		const c = load({ ...JSON.parse(JSON.stringify(toSave(a, ''))), ai: a.ai });
		expect(c.ai).toEqual(a.ai);
		const objects = c.objects.size;
		wake(c); // adds nothing the second time
		expect(c.objects.size).toBe(objects);
		until(c, 1, 21);
		expect(c.robots.every((r) => r.activity === 'charging')).toBe(true);
	});

	it('leaves ↶ to the child: what a robot does by itself is not in the undo history', () => {
		const w = island();
		until(w, 1, 16);
		expect(w.ai.memory.kopp).toEqual([expect.objectContaining({ kind: 'built' })]);
		expect(w.ai.memory.kopp[0].with).toBeUndefined();
		expect(w.undo).toEqual([]);
	});

	it('waits when the child presses ✋, and a job for the child comes first', () => {
		const w = island();
		until(w, 1, 8.2);
		drainEvents(w);
		apply(w, { t: 'stopRobots' });
		expect(drainEvents(w).filter((e) => e.t === 'robotSays')).toHaveLength(1);
		const still = w.robots.map((r) => [...r.pos]);
		until(w, 1, 8.7);
		expect(w.robots.map((r) => r.pos)).toEqual(still);
		until(w, 1, 9.2);
		apply(w, { t: 'assignTask', robot: 'tilk', task: { cap: 'move', args: { to: [40, 3, 32] } } });
		expect(robot(w, 'tilk').queue[0]).toMatchObject({ source: 'child' });
	});

	it('says at most one thing a minute that nobody asked for, and nothing in calm mode', () => {
		const w = island();
		w.treasures = [];
		const talk: [number, string][] = [];
		const listen = () => {
			for (const e of drainEvents(w)) if (e.t === 'robotSays') talk.push([w.time, e.line]);
		};
		until(w, 1, 13.9, listen); // before Tilk asks for help
		expect(talk.length).toBeGreaterThan(1);
		talk.slice(1).forEach(([t], i) => expect(t - talk[i][0]).toBeGreaterThanOrEqual(1200));
		talk.length = 0;
		w.calm = true;
		until(w, 2, 10, listen);
		expect(talk).toEqual([]);
	});
});

describe('the evening', () => {
	it('lights the lamps and the windows, and the morning puts them out', () => {
		const w = island();
		const at = [30, 3, 20] as [number, number, number];
		apply(w, { t: 'placeObject', def: 'lamp', at, rot: 0, size: 'M', colors: [] });
		const lamp = () => [...w.objects.values()].find((o) => o.defId === 'lamp')!.state?.on;
		until(w, 1, 19.9);
		expect(lamp()).toBeFalsy();
		until(w, 1, 20.1);
		expect(lamp()).toBe(true);
		until(w, 2, 6.1);
		expect(lamp()).toBe(false);
	});
});

describe('the carrots', () => {
	it('are planted, watered and harvested by Tilk over two days', () => {
		const w = island();
		const stages: number[] = [];
		until(w, 2, 12, () => {
			const s = stageOf(bed(w));
			if (s !== stages.at(-1)) stages.push(s);
		});
		expect(stages).toEqual([0, 1, 2, 3, 0]);
		expect(dayOf(w)).toBe(2);
	});

	it('are planted, watered and harvested by the child, with a night in between', () => {
		const w = island();
		w.living = false; // nobody helps
		const tap = () => (apply(w, { t: 'tapObject', id: bed(w).id }), stageOf(bed(w)));
		expect([tap(), tap(), tap()]).toEqual([1, 2, 2]); // the wet bed waits
		until(w, 2, 6.1);
		expect(stageOf(bed(w))).toBe(3);
		expect(tap()).toBe(0);
		expect(w.ai.memory.tilk).toEqual([{ day: 1, kind: 'planted', what: 'carrot', with: 'child' }]);
	});

	it('are ripe after a nap through the night, but not after one in the early morning', () => {
		const w = island();
		w.living = false;
		const at = [32, 3, 34] as [number, number, number];
		apply(w, { t: 'placeObject', def: 'bed', at, rot: 0, size: 'M', colors: [] });
		const nap = [...w.objects.values()].find((o) => o.defId === 'bed')!.id;
		const tap = (id: string) => apply(w, { t: 'tapObject', id }).ok;
		w.time = 7 * TICKS_PER_HOUR;
		tap(bed(w).id);
		tap(bed(w).id);
		expect(tap(nap)).toBe(true);
		expect([dayOf(w), hourOf(w), stageOf(bed(w))]).toEqual([1, 8, 2]);
		expect(tap(nap)).toBe(true);
		expect([dayOf(w), hourOf(w), stageOf(bed(w))]).toEqual([2, 8, 3]);
	});

	it('bring Tilk to ask for help, and it is glad when the child waters them', () => {
		const w = island();
		const said: string[] = [];
		until(w, 1, 20, () => {
			for (const e of drainEvents(w)) {
				if (e.t !== 'robotSays') continue;
				said.push(e.line);
				if (e.line === 'tilk.thirsty') apply(w, { t: 'tapObject', id: bed(w).id });
			}
		});
		expect(said.filter((l) => l === 'tilk.thirsty')).toHaveLength(1);
		expect(said).toContain('tilk.growing');
		expect(stageOf(bed(w))).toBe(2);
		expect(w.ai.memory.tilk).toContainEqual({
			day: 1,
			kind: 'helped',
			what: 'carrot',
			with: 'child'
		});
	});
});
