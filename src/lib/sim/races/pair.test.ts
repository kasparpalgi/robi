import { describe, expect, it } from 'vitest';
import { RoadKind } from '#lib/shared/garage.ts';
import type { RaceKind } from '#lib/shared/save.ts';
import { LEVELS } from '../challenge.ts';
import { apply } from '../commands.ts';
import { laneBox } from '../course.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { cellOf } from '../path.ts';
import { goalOf } from '../race.ts';
import { toSave } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { drainEvents, type GameEvent, type World } from '../world.ts';
import { KINDS } from './index.ts';

const IDS = ['p1', 'p1b'];
const MATE = 'p1b';
function island() {
	const w = createWorld(2026);
	wake(w);
	apply(w, { t: 'pair', face: { look: 2, color: 4 } });
	for (let i = 0; i < 40; i++) tick(w);
	drainEvents(w);
	return w;
}
const mate = (w: World) => w.players.get(MATE)!;
const start = (w: World, kind: RaceKind, goals = [2, 2], road: RoadKind = 'forest') =>
	apply(w, { t: 'startRace', kind, level: 0, goal: goals[0], mate: goals[1], road });
/** Taps where the runner of a lane goes next. */
function run(w: World, lane: number) {
	const { kind, sides } = w.race!;
	const [x, y, z] = cellOf(goalOf(w.race!, lane));
	const at = kind !== 'tower' ? [x, y, z] : sides[lane].has ? [x, y, z + 1] : [x, y + 1, z];
	apply(w, { t: 'walkTo', at: at as [number, number, number] }, undefined, IDS[lane]);
}
/** Runs the race with these lanes until somebody has won. */
function play(w: World, lanes: number[]) {
	const events: GameEvent[] = [];
	for (let t = 0; w.race!.step !== 'over'; t++) {
		expect(t).toBeLessThan(20 * 300);
		if (t % 10 === 0) for (const lane of lanes) run(w, lane);
		tick(w);
		for (const [lane, id] of IDS.entries()) {
			const { min, max } = laneBox(w.race!, lane);
			const [x] = w.players.get(id)!.pos;
			expect(x >= min[0] && x <= max[0]).toBe(true);
		}
		events.push(...drainEvents(w));
	}
	return events;
}
const everything = (w: World) =>
	JSON.stringify([toSave(w, ''), w.challenge, w.garage, mate(w).pos, mate(w).seat]);

describe('two at one computer race', () => {
	it.each(KINDS.flatMap((kind) => [[kind, 0] as const, [kind, 1] as const]))(
		'%s can be won in lane %i, and the island and the stars are as they were',
		(kind, lane) => {
			const w = island();
			const before = everything(w);
			expect(start(w, kind).ok).toBe(true);
			const events = play(w, [lane]);
			expect(w.race!.winner).toBe(lane);
			expect(events).toContainEqual({ t: 'pairOver', lane });
			expect(events.some((e) => e.t === 'raceOver')).toBe(false);
			while (w.race) tick(w);
			expect(everything(w)).toBe(before);
		}
	);

	it.each(RoadKind.options)('both drive at once on the road %s, and it is close', (road) => {
		const w = island();
		start(w, 'rally', [6, 6], road);
		play(w, [0, 1]);
		expect(Math.min(...w.race!.sides.map((s) => s.done))).toBeGreaterThanOrEqual(5);
		expect(w.race!.cars[0].color).not.toBe(w.race!.cars[1].color);
	});

	it('nobody runs before the start, and then the keys of each move only that one', () => {
		const w = island();
		start(w, 'chest');
		const from = [p1(w), mate(w)].map((p) => p.pos[2]);
		const go = (id: string) => apply(w, { t: 'steer', x: 0, z: -1, jump: false }, undefined, id);
		while (w.race!.step === 'count') {
			expect(go(MATE).ok).toBe(true);
			tick(w);
			if (w.race!.step === 'count') expect(mate(w).pos[2]).toBe(from[1]);
		}
		for (let i = 0; i < 5; i++) (go(MATE), tick(w));
		expect(mate(w).pos[2]).toBeLessThan(from[1] - 0.5);
		expect(p1(w).pos[2]).toBe(from[0]);
	});

	it('the car of the second one is pushed, slowed and honks like the first', () => {
		const w = island();
		start(w, 'rally', [6, 6]);
		const tricks = play(w, [1]).flatMap((e) => (e.t === 'raceTrick' ? [e.lane] : []));
		expect(new Set(tricks)).toEqual(new Set([1]));
		w.race!.step = 'run';
		drainEvents(w);
		apply(w, { t: 'steer', x: 0, z: 0, jump: true }, undefined, MATE);
		tick(w);
		expect(drainEvents(w)).toContainEqual({
			t: 'raceTrick',
			lane: 1,
			trick: 'horn',
			cone: undefined
		});
	});

	it('the second one can steer, but not stop the race or build', () => {
		const w = island();
		start(w, 'tower');
		for (const cmd of [{ t: 'leaveRace' }, { t: 'undo' }, { t: 'pair', face: null }] as const)
			expect(apply(w, cmd, undefined, MATE)).toEqual({ ok: false, reason: 'racing' });
		apply(w, { t: 'leaveRace' });
		apply(w, { t: 'startRace', kind: 'tower', level: 0 }); // against Kopp the second one only waits
		expect(apply(w, { t: 'steer', x: 1, z: 0, jump: false }, undefined, MATE).ok).toBe(false);
	});

	it('needs the second one, and each may need another number', () => {
		const w = island();
		start(w, 'carrots', [3, LEVELS.carrots[0].goal]);
		expect(w.race!.sides.map((s) => [s.who, s.goal])).toEqual([
			['child', 3],
			['mate', 5]
		]);
		apply(w, { t: 'leaveRace' });
		apply(w, { t: 'pair', face: null });
		expect(start(w, 'carrots')).toEqual({ ok: false, reason: 'unknownPlayer' });
		expect(w.race).toBeNull();
	});
});
