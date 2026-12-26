import { beforeEach, describe, expect, it } from 'vitest';
import { P1, type Rot, type Vec3 } from '#lib/shared/save.ts';
import { apply, type Command } from '../commands.ts';
import { join, part } from '../company.ts';
import { blocked } from '../collide.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { cellOf } from '../path.ts';
import { newPlayer, playerOf } from '../players.ts';
import { startQuest } from '../quest/quest.ts';
import { toSave } from '../serialize.ts';
import { spawnRobots } from '../robots/walk.ts';
import { flatSpot } from '../spots.ts';
import { flatWorld, p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { WATER, drainEvents, index, setObject, type World } from '../world.ts';
import { tickTrips } from './trip.ts';
import { waterAt } from './water.ts';

// p1 stands at [32, 1, 32] with a car beside it that looks along +z, and p2 on its other side.

let w: World;
const OK = { ok: true, undo: [] };
const p2 = () => playerOf(w, 'p2');
const by = (id: string, cmd: Command) => apply(w, cmd, undefined, id);
const both = (cmd: Command) => [by(P1, cmd), by('p2', cmd)];
const put = (id: string, defId: string, at: Vec3, rot: Rot = 0) =>
	setObject(w, id, { id, defId, at, rot, size: 'M', colors: [] });
const run = (ticks: number) => {
	const heard = [];
	for (let i = 0; i < ticks; i++) {
		tick(w);
		heard.push(...drainEvents(w));
	}
	return heard;
};
const steer = (id: string, x: number, z: number) => by(id, { t: 'steer', x, z, jump: false });
const car = () => w.objects.get('car')!;
const tap = { t: 'tapObject', id: 'car' } as const;
const tricks = (events: ReturnType<typeof run>) =>
	events.flatMap((e) => (e.t === 'trick' ? [e.trick] : []));

beforeEach(() => {
	w = flatWorld();
	w.robots = [];
	put('car', 'car', [34, 1, 32]);
	w.players.set('p2', newPlayer([36.5, 1, 32.5]));
	run(2);
});

describe('two in a car', () => {
	it('the first one drives, the second sits beside, and there is no room for a third', () => {
		expect(by(P1, tap)).toEqual(OK);
		expect(by('p2', tap)).toEqual(OK);
		expect([p1(w).seat, p2().seat]).toEqual([
			{ in: 'car', wheel: true },
			{ in: 'car', wheel: false }
		]);
		w.players.set('p3', newPlayer([36.5, 1, 34.5]));
		expect(by('p3', tap)).toEqual({ ok: false, reason: 'full' });
		steer(P1, 0, 1);
		steer('p2', 0, -1); // does nothing
		run(40);
		expect(p1(w).pos[2]).toBeGreaterThan(42);
		expect(p2().pos).toEqual(p1(w).pos);
		expect(car().at[2]).toBeGreaterThan(40); // and the car is there too
	});

	it('is only for those who are near', () => {
		p1(w).pos = [10.5, 1, 10.5];
		expect(by(P1, tap)).toEqual({ ok: false, reason: 'tooFar' });
		expect(w.trips).toEqual([]);
	});

	it('"sit" never takes the wheel', () => {
		const sit = { t: 'sit', id: 'car' } as const;
		expect(by('p2', sit)).toEqual({ ok: false, reason: 'notYours' });
		by(P1, tap);
		expect(by('p2', sit)).toEqual(OK);
		by(P1, { t: 'getOut' });
		expect(by('p2', sit)).toEqual({ ok: false, reason: 'notYours' });
		expect(p2().seat).toEqual({ in: 'car', wheel: false });
		expect(by('p2', tap)).toEqual(OK); // but a tap on the car does, when it is free
		expect(p2().seat).toEqual({ in: 'car', wheel: true });
	});

	it('a tap on the ground drives there, faster than on foot, and only for the driver', () => {
		both(tap);
		expect(by('p2', { t: 'walkTo', at: [34, 1, 50] })).toEqual({ ok: false, reason: 'riding' });
		by(P1, { t: 'walkTo', at: [44, 1, 50] });
		run(70); // on foot it takes over 90
		expect(cellOf(p1(w).pos)).toEqual([44, 1, 50]);
		expect(p1(w).target).toBeNull();
	});

	it('either one gets out on dry ground beside it, and the last one leaves it standing', () => {
		for (const [first, last] of [
			[P1, 'p2'],
			['p2', P1]
		]) {
			both(tap);
			steer(P1, 1, 0);
			run(20);
			expect(by(first, { t: 'getOut' })).toEqual(OK);
			expect(by(first, { t: 'getOut' })).toEqual({ ok: false, reason: 'notRiding' });
			const out = playerOf(w, first);
			const [x, y, z] = out.pos;
			expect(blocked(w, { min: [x - 0.3, y, z - 0.3], max: [x + 0.3, y + 1.8, z + 0.3] })).toBe(
				false
			);
			expect(playerOf(w, last).seat?.in).toBe('car');
			by(last, { t: 'getOut' });
			expect(w.trips).toEqual([]);
			steer(P1, 0, 0);
			run(5);
			p1(w).pos = [car().at[0] + 0.5, 1, 30.5];
			p2().pos = [car().at[0] + 2.5, 1, 30.5];
		}
	});
});

describe('a driver who is not there any more', () => {
	it.each([
		['leaves the island', () => part(w, 'p2')],
		['gets out', () => void by('p2', { t: 'getOut' })],
		['falls silent', () => void by('p2', { t: 'away', away: true })]
	])('and %s: the car stops, and the other one walks off', (_, go) => {
		by('p2', tap);
		by(P1, tap);
		steer('p2', 0, 1);
		run(20);
		go();
		run(30);
		const { pos } = p1(w);
		run(20);
		expect(p1(w).pos).toEqual(pos); // not taken along
		expect(p1(w).seat).toEqual({ in: 'car', wheel: false });
		expect(by(P1, { t: 'walkTo', at: [28, 1, 40] })).toEqual(OK);
		expect(p1(w).seat).toBeNull();
		run(100);
		expect(cellOf(p1(w).pos)).toEqual([28, 1, 40]);
	});

	it('the keys get out too', () => {
		by('p2', tap);
		by(P1, tap);
		part(w, 'p2');
		steer(P1, -1, 0);
		run(20);
		expect(p1(w).seat).toBeNull();
		expect(p1(w).pos[0]).toBeLessThan(33);
	});

	it('the first player, who sleeps where it stands, does not keep the wheel', () => {
		both(tap);
		part(w, P1);
		expect(p1(w).seat).toBeNull();
		expect(by('p2', tap)).toEqual(OK);
		steer('p2', 0, 1);
		run(20);
		expect(p2().pos[2]).toBeGreaterThan(36);
		join(w, P1);
		expect(p1(w).away).toBe(false);
	});
});

describe('on the road', () => {
	it('stops for whoever stands in front, and pushes animals aside', () => {
		by(P1, tap);
		p2().pos = [34.5, 1, 40.5];
		w.animals = [
			{ id: 'hen', kind: 'hen', home: [34, 1, 36], pos: [34.6, 1, 36.5], to: null, rest: 999 }
		];
		steer(P1, 0, 1);
		run(60);
		expect(p1(w).pos[2]).toBeGreaterThan(38);
		expect(p1(w).pos[2]).toBeLessThan(39.5);
		expect(p2().pos).toEqual([34.5, 1, 40.5]);
		expect(Math.abs(w.animals[0].pos[0] - 34.5)).toBeGreaterThan(0.8);
	});

	it('goes past a robot at work in the next lane, waits for one in front, and pushes an idle one aside', () => {
		spawnRobots(w);
		const [kopp, tilk, piilu] = w.robots;
		kopp.pos = [35.6, 1, 36.5];
		tilk.pos = [34.6, 1, 40.5];
		piilu.pos = [34.5, 1, 48.5];
		kopp.queue = piilu.queue = [{ cap: 'wait' } as never];
		w.robots = [kopp, tilk];
		by(P1, tap);
		steer(P1, 0, 1);
		for (let i = 0; i < 30; i++) tickTrips(w);
		expect(p1(w).pos[2]).toBeGreaterThan(41);
		expect(kopp.pos).toEqual([35.6, 1, 36.5]);
		expect(Math.abs(tilk.pos[0] - p1(w).pos[0])).toBeGreaterThan(0.8);
		w.robots = [piilu];
		for (let i = 0; i < 40; i++) tickTrips(w);
		expect(p1(w).pos[2]).toBeGreaterThan(46);
		expect(p1(w).pos[2]).toBeLessThan(47.5);
	});

	it('a tap drives round a pond, and not into it', () => {
		by(P1, tap);
		for (let x = 30; x < 40; x++) for (const z of [38, 39]) w.blocks[index(x, 1, z)] = WATER; // one could wade through
		by(P1, { t: 'walkTo', at: [34, 1, 38] });
		run(60);
		expect(cellOf(p1(w).pos)).toEqual([34, 1, 37]);
		by(P1, { t: 'walkTo', at: [34, 1, 44] });
		for (let i = 0; i < 100; i++) {
			run(1);
			expect(waterAt(w, p1(w).pos[0], p1(w).pos[2])).toBeNull();
		}
		expect(cellOf(p1(w).pos)).toEqual([34, 1, 44]);
	});

	it('a tap drives round a robot at work, also when the car waits right behind it', () => {
		spawnRobots(w);
		const [kopp] = w.robots;
		w.robots = [kopp];
		kopp.pos = [34.5, 1, 40.5];
		kopp.queue = [{ cap: 'wait' } as never];
		by(P1, tap);
		const drive = (ticks: number) => {
			for (let i = 0; i < ticks; i++) tickTrips(w);
		};
		steer(P1, 0, 1);
		drive(40);
		expect(p1(w).pos[2]).toBeLessThan(39.5); // it waits
		steer(P1, 0, 0);
		by(P1, { t: 'walkTo', at: [34, 1, 48] });
		drive(80);
		expect(cellOf(p1(w).pos)).toEqual([34, 1, 48]);
		expect(kopp.pos).toEqual([34.5, 1, 40.5]);
	});

	it('goes up a step, and not through a wall or into the water', () => {
		by(P1, tap);
		for (let x = 30; x < 40; x++) {
			w.blocks[index(x, 1, 38)] = 5;
			for (const y of [1, 2, 3]) w.blocks[index(x, y, 28)] = 5;
			w.blocks[index(x, 0, 46)] = WATER;
			w.blocks[index(x, 0, 47)] = WATER;
		}
		steer(P1, 0, 1);
		run(80);
		expect(p1(w).pos[2]).toBeGreaterThan(45);
		expect(p1(w).pos[2]).toBeLessThan(46);
		steer(P1, 0, -1);
		run(120);
		expect(p1(w).pos[2]).toBeCloseTo(29.45, 1);
	});

	it('cannot be moved or taken away while somebody sits in it, but it can be painted', () => {
		by(P1, tap);
		const edit = (patch: object) => by('p2', { t: 'editObject', id: 'car', patch });
		expect(edit({ at: [20, 1, 20] })).toEqual({ ok: false, reason: 'riding' });
		expect(edit({ rot: 1 })).toEqual({ ok: false, reason: 'riding' });
		expect(by('p2', { t: 'removeObject', id: 'car' })).toEqual({ ok: false, reason: 'riding' });
		expect(edit({ colors: [3, 4] }).ok).toBe(true);
	});

	it('↶ of the paint leaves it where it has been driven, and ↶ of the car itself puts everybody out', () => {
		setObject(w, 'car', null);
		expect(
			by(P1, { t: 'placeObject', def: 'car', at: [34, 1, 32], rot: 0, size: 'M', colors: [] }).ok
		).toBe(true);
		const id = [...w.objects.keys()].at(-1)!;
		by(P1, { t: 'editObject', id, patch: { colors: [3, 4] } });
		by(P1, { t: 'tapObject', id });
		by('p2', { t: 'tapObject', id });
		steer(P1, 0, 1);
		run(20);
		const { at } = w.objects.get(id)!;
		by(P1, { t: 'undo' });
		expect(w.objects.get(id)).toMatchObject({ at, colors: [] });
		by(P1, { t: 'undo' });
		run(1);
		expect(w.objects.has(id)).toBe(false);
		expect([p1(w).seat, p2().seat, w.trips.length]).toEqual([null, null, 0]);
	});

	it('is saved where it stands', () => {
		both(tap);
		steer(P1, 0, 1);
		run(30);
		const save = toSave(w, '');
		expect(save.objects.find((o) => o.id === 'car')!.at).toEqual(car().at);
		expect(JSON.stringify(save)).not.toContain('seat');
	});

	it('waits for a race, and football puts everybody out', () => {
		both(tap);
		expect(by(P1, { t: 'startRace', kind: 'tower', level: 0 }).ok).toBe(true);
		expect(p1(w).seat).toBeNull();
		run(10);
		by(P1, { t: 'leaveRace' });
		expect(p1(w).seat).toEqual({ in: 'car', wheel: true });
		by(P1, { t: 'startMatch' });
		expect([p1(w).seat, p2().seat, w.trips.length]).toEqual([null, null, 0]);
	});

	it('a tap on a swing gets out of the car first', () => {
		put('swing', 'swing', [37, 1, 33]);
		by(P1, tap);
		expect(by(P1, { t: 'tapObject', id: 'swing' })).toEqual(OK);
		expect(p1(w).seat).toBeNull();
		expect(p1(w).ride?.kind).toBe('swing');
	});
});

describe('a boat', () => {
	it('goes on the lake and not on land, and the way out is to the shore', () => {
		w = createWorld(2026);
		const lake = [...Array(64 * 64).keys()].map((i) => [i % 64, i >> 6]);
		const wet = lake.filter(([x, z]) => w.blocks[index(x, 1, z)] === WATER);
		const [x, z] = wet[wet.length >> 1];
		put('boat', 'boat', [x, 1, z]);
		p1(w).pos = [x + 1.5, 1, z + 0.5];
		expect(by(P1, { t: 'tapObject', id: 'boat' })).toEqual(OK);
		expect(p1(w).seat?.wheel).toBe(true);
		for (const [dx, dz] of [
			[1, 0],
			[0, 1],
			[-1, 0],
			[0, -1]
		]) {
			steer(P1, dx, dz);
			run(80);
			const [bx, y, bz] = p1(w).pos;
			expect(waterAt(w, bx, bz)).toBe(2);
			expect(y).toBe(2);
		}
		expect(w.objects.get('boat')!.at[1]).toBe(2);
		by(P1, { t: 'getOut' });
		const [ox, oy, oz] = cellOf(p1(w).pos);
		expect(waterAt(w, ox, oz)).toBeNull();
		expect(oy).toBeGreaterThanOrEqual(2);
	});

	it('on land only plays, as before', () => {
		put('boat', 'boat', [30, 1, 32]);
		expect(by(P1, { t: 'tapObject', id: 'boat' })).toEqual(OK);
		expect(p1(w).seat).toBeNull();
		expect(waterAt(createWorld(2026), 0, 0)).toBe(1); // the sea
	});
});

describe('the little challenges', () => {
	it('a ramp throws the car into the air, by the keys and by a tap', () => {
		put('ramp', 'ramp', [34, 1, 44], 2); // it rises towards +z
		for (const go of [() => steer(P1, 0, 1), () => by(P1, { t: 'tapObject', id: 'ramp' })]) {
			put('car', 'car', [34, 1, 32]);
			p1(w).pos = [32.5, 1, 32.5];
			by(P1, tap);
			go();
			let top = 0;
			const heard = [];
			for (let i = 0; i < 70; i++) {
				heard.push(...run(1));
				top = Math.max(top, p1(w).pos[1]);
			}
			expect(tricks(heard)).toEqual(['jump']);
			expect(top).toBeGreaterThan(3.3);
			expect(p1(w).pos[1]).toBe(1);
			expect(p1(w).pos[2]).toBeGreaterThan(47);
			steer(P1, 0, 0);
			by(P1, { t: 'getOut' });
		}
	});

	it('a cone falls over, and stands up again', () => {
		put('cone', 'cone', [34, 1, 38]);
		by(P1, tap);
		steer(P1, 0, 1);
		expect(tricks(run(30))).toEqual(['cone']);
		expect(w.objects.get('cone')!.state?.on).toBe(true);
		steer(P1, 0, 0);
		run(100);
		expect(w.objects.get('cone')!.state?.on).toBe(false);

		// One that lay there when the island was saved.
		by(P1, { t: 'getOut' });
		setObject(w, 'cone', { ...w.objects.get('cone')!, state: { on: true } });
		p1(w).pos = [car().at[0] + 2.5, 1, car().at[2] + 0.5];
		by(P1, tap);
		run(2);
		expect(w.objects.get('cone')!.state?.on).toBe(false);
	});

	it('Kopp cheers for three cones in a row, each on the other side', () => {
		w = flatWorld();
		put('car', 'car', [34, 1, 32]);
		for (const i of [0, 1, 2, 3]) put(`cone${i}`, 'cone', [34, 1, 38 + 4 * i]);
		by(P1, tap);
		const heard = [];
		for (const [x, z] of [
			[32, 38],
			[36, 42],
			[32, 46],
			[36, 50]
		]) {
			by(P1, { t: 'walkTo', at: [x, 1, z] });
			heard.push(...run(25));
		}
		expect(tricks(heard)).toEqual(['slalom']);
		expect(heard).toContainEqual({ t: 'robotSays', robot: 'kopp', line: 'kopp.slalom' });
	});

	it('a puddle splashes once each time', () => {
		put('puddle', 'puddle', [34, 1, 38]);
		by(P1, tap);
		steer(P1, 0, 1);
		expect(tricks(run(40))).toEqual(['splash']);
		steer(P1, 0, -1);
		expect(tricks(run(60))).toEqual(['splash']);
	});
});

describe('in the adventure', () => {
	/** Ticks until the first animal is clean, 14 blocks away. */
	function wash(drive: boolean) {
		w = createWorld(2026);
		w.players.set('p2', newPlayer([34.5, 3, 32.5]));
		put('car', 'car', [33, 3, 34]);
		startQuest(w, P1);
		const [animal, ...rest] = w.quest!.animals;
		for (const a of rest) a.jam = 0;
		const [x, , z] = p1(w).pos;
		animal.pos = [x, 3, z - 14];
		animal.home = cellOf(animal.pos);
		if (drive) both(tap);
		both({ t: 'wash', id: animal.id });
		expect([p1(w).wash === null, p2().wash === null]).toEqual([drive, false]);
		if (!drive) p1(w).wash = null;
		let ticks = 0;
		while (animal.jam && ++ticks < 600) run(1);
		expect(animal.by).toBe('p2');
		return ticks;
	}

	it('the one beside washes, and it is faster than on foot', () => {
		const [car, feet] = [wash(true), wash(false)];
		expect(car).toBeLessThan(feet * 0.75);
	});

	// Rounds in which the car once turned back and forth between two animals for good.
	it.each([26, 105, 108, 135, 139, 145, 221, 223, 224])(
		'two who press 💦 all the time get to an animal (round %i)',
		(i) => {
			w = createWorld(1 + (i % 40) * 977);
			wake(w);
			run(20 + 7 * i);
			put('car', 'car', flatSpot(w, 1, 2, cellOf(p1(w).pos))!);
			w.players.set('p2', newPlayer([...p1(w).pos]));
			expect(both(tap)).toEqual([OK, OK]);
			startQuest(w, P1);
			let seconds = 0;
			while (!w.quest!.animals.some((a) => a.by) && ++seconds < 30) {
				both({ t: 'wash' });
				run(20);
			}
			expect(seconds).toBeLessThan(30);
		}
	);

	it('one who drives alone stops there and washes', () => {
		w = createWorld(2026);
		put('car', 'car', [33, 3, 34]);
		startQuest(w, P1);
		by(P1, tap);
		by(P1, { t: 'wash' });
		for (let i = 0; i < 600 && !w.quest!.animals.some((a) => a.by); i++) run(1);
		expect(w.quest!.animals.some((a) => a.by === P1)).toBe(true);
		expect(p1(w).seat?.wheel).toBe(true);
	});
});
