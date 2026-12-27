import { RoadKind, type Car } from '#lib/shared/garage.ts';
import { describe, expect, it } from 'vitest';
import type { RaceKind, Vec3 } from '#lib/shared/save.ts';
import { Say, type Hear } from '#lib/shared/together.ts';
import { LEVELS } from '#lib/sim/challenge.ts';
import { apply } from '#lib/sim/commands.ts';
import { createWorld } from '#lib/sim/island.ts';
import { wake } from '#lib/sim/life.ts';
import { cellOf } from '#lib/sim/path.ts';
import { goalOf } from '#lib/sim/race.ts';
import { KINDS } from '#lib/sim/races/index.ts';
import { toSave } from '#lib/sim/serialize.ts';
import { TICK_SECONDS, step } from '#lib/sim/tick.ts';
import { drainEvents, type World } from '#lib/sim/world.ts';
import { createHub } from './together.ts';
import { p1 } from '#lib/sim/testing.ts';

const CARS: [Car, Car] = [
	{ kind: 'truck', color: 9 },
	{ kind: 'racer', color: 4 }
];
const runner = (level = 0, goal = 4, car = CARS[0]) => ({
	...{ look: 1, color: 2, level, goal },
	...{ reads: null, car }
});

function house() {
	let time = 0;
	const hub = createHub(() => time);
	const open = (
		id: string,
		world = 'main',
		guest = false,
		was?: 'owner' | 'joined',
		me?: string
	) => {
		const heard: Hear[] = [];
		let closed = false;
		const leave = hub.join({
			id,
			world,
			guest,
			was,
			me,
			tell: (m) => heard.push(m),
			close: () => (closed = true)
		});
		return {
			id,
			heard,
			leave: leave!,
			closed: () => closed,
			say: (m: Say) => hub.say(id, m),
			last: <T extends Hear['t']>(t: T) =>
				heard.findLast((m) => m.t === t) as Extract<Hear, { t: T }> | undefined
		};
	};
	const pass = (ms: number, ...alive: { say: (m: Say) => boolean }[]) => {
		for (const end = time + ms; time < end; hub.sweep()) {
			time += 5000;
			for (const p of alive) p.say({ t: 'here' });
		}
	};
	return { hub, open, pass, wait: (ms: number) => void (time += ms) };
}

describe('who has an island', () => {
	const owner = { t: 'role', role: 'owner', me: 'p1' };

	it('the first page saves it, and the next ones join as other players. Another island is free', () => {
		const { hub, open } = house();
		const [a, b, c, d] = [open('a'), open('b'), open('c', 'teine'), open('d')];
		expect(a.last('role')).toEqual(owner);
		expect(b.last('role')).toEqual({ t: 'role', role: 'joined', me: 'p2' });
		expect(c.last('role')).toEqual(owner);
		expect(d.last('role')).toMatchObject({ me: 'p3' });
		expect(a.last('others')).toMatchObject({ count: 3 });
		expect([hub.holds('main', 'a'), hub.holds('main', 'b')]).toEqual([true, false]);
		b.leave();
		expect(open('e').last('role')).toMatchObject({ role: 'joined', me: 'p2' });
	});

	it('a reload gets it back when nobody else has the whole of it', () => {
		const { open, pass } = house();
		const [a, b] = [open('a'), open('b')]; // b is still choosing its avatar
		a.leave();
		pass(10_000, b);
		const again = open('a2');
		expect(again.last('role')).toEqual(owner);
		pass(60_000, again, b);
		expect(b.last('reload')).toBeUndefined();
	});

	it('one who has joined gets it at once when the first one goes, and the old one joins it later', () => {
		const { hub, open, pass } = house();
		const [a, b] = [open('a'), open('b')];
		b.say({ t: 'enter' });
		expect(a.last('give')).toMatchObject({ to: 'p2' });
		a.say({ t: 'whole', to: 'p2', at: 0, world: '{}', turns: [] });
		expect(b.last('whole')).toMatchObject({ world: '{}' });
		a.leave();
		expect(b.last('hold')).toBeDefined();
		expect(b.last('alone')).toBeDefined();
		expect([hub.holds('main', 'a'), hub.holds('main', 'b')]).toEqual([false, true]);
		expect(hub.knows('main', 'a')).toBe(true); // b has all that a had built
		const back = open('a', 'main', false, 'owner', 'p1');
		expect(back.last('role')).toEqual({ t: 'role', role: 'joined', me: 'p1' });

		// Another device is the first player by now: this page starts again.
		back.leave();
		open('c');
		expect(open('a', 'main', false, 'owner', 'p1').last('reload')).toBeDefined();
		pass(1000, b);
	});

	it('a page that crashed is gone after a while, and one that comes back still has its island', () => {
		const { open, pass } = house();
		const [a, b] = [open('a'), open('b', 'teine')]; // nobody waits for its island
		pass(25_000, b);
		expect(a.closed()).toBe(true);
		expect(a.say({ t: 'here' })).toBe(false);
		expect(b.last('others')).toMatchObject({ count: 0 });
		expect(open('a', 'main', false, 'owner', 'p1').last('role')).toEqual(owner);
	});

	it.each(['crashed', 'closed'])(
		'a game that %s frees the island within 30 seconds for one who has not got it yet',
		(how) => {
			for (const phase of [0, 1000, 4999]) {
				const { hub, open, pass, wait } = house();
				const [a, b] = [open('a'), open('b')];
				wait(phase);
				a.say(how === 'closed' ? { t: 'bye' } : { t: 'here' }); // its last word, between two sweeps
				wait(5000 - phase);
				hub.sweep();
				pass(10_000, b);
				expect(b.last('reload')).toBeUndefined(); // not at once: it may be a reload
				pass(15_000, b);
				expect(b.last('reload')).toBeDefined();
				b.leave();
				expect(open('b2').last('role')).toEqual(owner);
				expect([hub.holds('main', 'a'), hub.holds('main', 'b2')]).toEqual([false, true]);
			}
		}
	);

	it('a page that was asleep alone may not save over the one that got the island, and starts again', () => {
		const { hub, open, pass } = house();
		open('a');
		pass(30_000);
		const b = open('b');
		expect(b.last('role')).toEqual(owner);
		expect([hub.holds('main', 'a'), hub.knows('main', 'a')]).toEqual([false, false]); // kept as a copy
		expect(open('a', 'main', false, 'owner', 'p1').last('reload')).toBeDefined();

		// The other one has built and gone.
		b.leave();
		expect(open('a', 'main', false, 'owner', 'p1').last('reload')).toBeDefined();
		expect(hub.holds('main', 'a')).toBe(false);
		expect(open('a2').last('role')).toEqual(owner);
	});

	it('after a restart of the server the island goes to the page that had it, whoever is back first', () => {
		const { hub, open, pass } = house();
		const b = open('b', 'main', false, 'joined', 'p2');
		expect(b.last('role')).toEqual({ t: 'role', role: 'joined', me: 'p2' });
		b.say({ t: 'enter' });
		expect(hub.holds('main', 'a')).toBe(true); // it may save before it is back
		const a = open('a', 'main', false, 'owner', 'p1');
		expect(a.last('role')).toEqual(owner);
		expect(a.last('give')).toMatchObject({ to: 'p2' });
		pass(60_000, a, b);
		expect(b.last('reload')).toBeUndefined();

		const other = house();
		const alone = other.open('b', 'main', false, 'joined', 'p2'); // nobody else comes back
		other.pass(30_000, alone);
		expect(alone.last('reload')).toBeDefined();
	});

	it('when the parent takes an old copy, every open game starts again with it', () => {
		const { hub, open } = house();
		const [a, b] = [open('a'), open('b')];
		hub.replaced('main');
		for (const p of [a, b]) expect(p.last('reload')).toBeDefined();
		expect(hub.holds('main', 'a')).toBe(false);
	});

	it('the old connection of a page that opened a new one does not close it', () => {
		const { open } = house();
		const old = open('a');
		const now = open('a');
		old.leave();
		expect(now.say({ t: 'here' })).toBe(true);
	});

	it('a guest never gets the island, even alone, nor the world, nor a word in it', () => {
		const { hub, open, pass } = house();
		const guest = open('g', 'main', true);
		expect(guest.last('role')).toMatchObject({ role: 'visitor' });
		pass(120_000, guest);
		const a = open('a');
		expect(a.last('role')).toEqual(owner);
		const b = open('b');
		b.say({ t: 'enter' });
		guest.say({ t: 'enter' });
		guest.say({ t: 'here', asks: [{ n: 1, cmd: { t: 'undo' } }] });
		guest.say({ t: 'whole', to: 'p2', at: 0, world: '{}', turns: [] });
		pass(1000, a, b, guest);
		hub.turn();
		expect(b.last('whole')).toBeUndefined();
		expect(guest.last('turn')).toBeUndefined();
		const orders = a.heard.flatMap((m) => (m.t === 'turn' ? m.orders : []));
		expect(orders.some((o) => o.cmd.t === 'undo')).toBe(false);
	});

	it('twenty pages at most', () => {
		const { open } = house();
		for (let i = 0; i < 20; i++) open(`p${i}`);
		expect(open('more').leave).toBeNull();
	});
});

describe('an invitation', () => {
	const invite = { t: 'invite', kind: 'chest', road: 'snow', runner: runner() } as const;

	it('is heard by the others, also by one who comes later, and can be taken back', () => {
		const { open } = house();
		const [a, b] = [open('a'), open('b')];
		a.say(invite);
		expect(b.last('invited')).toMatchObject({ kind: 'chest' });
		expect(a.last('invited')).toBeUndefined();
		const c = open('c');
		expect(c.last('invited')).toBeDefined();
		a.say({ t: 'leave' });
		expect(b.last('uninvited')).toBeDefined();
		expect(c.last('uninvited')).toBeDefined();
	});

	it('gets a no, and a yes starts it for both, each with their own stars', () => {
		const { open } = house();
		const [a, b, c] = [open('a'), open('b'), open('c')];
		a.say(invite);
		b.say({ t: 'leave' });
		expect(a.last('left')).toBeDefined();
		a.say(invite);
		b.say({ ...invite, kind: 'tower', runner: runner(2, 5) }); // the first one chose the race
		expect(a.last('start')).toEqual({
			t: 'start',
			kind: 'chest',
			road: 'snow',
			me: runner(),
			friend: runner(2, 5)
		});
		expect(b.last('start')).toMatchObject({ kind: 'chest', me: runner(2, 5), friend: runner() });
		expect(c.last('start')).toBeUndefined();
		expect(c.last('uninvited')).toBeDefined();
		b.leave(); // its connection breaks
		expect(a.heard.filter((m) => m.t === 'left')).toHaveLength(2);
	});

	it('only takes sensible messages', () => {
		const at = { t: 'at', at: [1, 0, 1], has: false, done: 0 };
		expect(Say.safeParse(at).success).toBe(true);
		for (const bad of [
			{ ...at, at: [1, 0, 1e9] },
			{ ...at, at: [1, 0, NaN] },
			{ ...at, done: 1e6 },
			{ ...invite, kind: 'toString' },
			{ ...invite, runner: runner(3) },
			{ t: 'won', lane: 0 }
		])
			expect(Say.safeParse(bad).success).toBe(false);
	});
});

describe('two islands race through the server', () => {
	const island = (seed: number) => {
		const w = createWorld(seed);
		wake(w);
		for (let i = 0; i < 40; i++) step(w, TICK_SECONDS);
		drainEvents(w);
		return w;
	};
	const saved = (w: World) => JSON.stringify(toSave(w, '')); // with the stars won

	/** Only taps where the hand points, every `slow` ticks. */
	function tap(w: World, t: number, slow: number) {
		if (t % slow || w.race?.step !== 'run') return;
		const { kind, sides } = w.race;
		const [x, y, z] = cellOf(goalOf(w.race, 0));
		const tower: Vec3 = sides[0].has ? [x, y, z + 1] : [x, y + 1, z];
		apply(w, { t: 'walkTo', at: kind === 'tower' ? tower : [x, y, z] });
	}

	function race(
		kind: RaceKind,
		slow: [number, number],
		levels: [number, number] = [0, 0],
		road: RoadKind = 'forest'
	) {
		const { open } = house();
		const worlds = [island(2026), island(7)]; // the course is not at the same place
		const before = worlds.map(saved);
		const pages = [open('a'), open('b', 'teine')];
		for (const [i, p] of pages.entries()) {
			const goal = LEVELS[kind][levels[i]].goal;
			worlds[i].garage.car = CARS[i];
			// The one who asks has chosen the road.
			const said = { runner: runner(levels[i], goal, CARS[i]), road: i ? 'forest' : road } as const;
			p.say({ t: 'invite', kind, ...said });
		}
		for (const [i, p] of pages.entries()) {
			const { me, friend, road } = p.last('start')!;
			const cmd = { t: 'startRace', kind, level: me.level, goal: me.goal, friend, road } as const;
			expect(apply(worlds[i], cmd).ok).toBe(true);
		}
		// Both see the car that the other one has chosen, on the same road.
		for (const [i, w] of worlds.entries())
			expect(w.race).toMatchObject({ road, cars: [CARS[i], CARS[1 - i]] });
		const read = [pages[0].heard.length, pages[1].heard.length];
		const says: string[][] = [[], []];
		const far = [0, 0]; // how far a friend is drawn from where it really is
		for (let t = 0; worlds.some((w) => w.race); t++) {
			expect(t).toBeLessThan(20 * 300);
			for (const [i, w] of worlds.entries()) {
				tap(w, t, slow[i]);
				step(w, TICK_SECONDS);
				for (const e of drainEvents(w)) if (e.t === 'robotSays') says[i].push(e.line);
				if (w.race?.step === 'run' && t % 2 === 0) {
					const at = p1(w).pos.map((v, k) => v - w.race!.at[k]) as [number, number, number];
					const { has, done } = w.race.sides[0];
					pages[i].say(Say.parse({ t: 'at', at, has, done }));
				}
			}
			for (const [i, w] of worlds.entries())
				for (const m of pages[i].heard.slice(read[i], (read[i] = pages[i].heard.length))) {
					if (m.t === 'at') apply(w, { ...m, t: 'friendAt' });
					if (m.t === 'won') apply(w, { t: 'raceWon', lane: m.lane });
				}
			const [a, b] = worlds.map((w) => w.race);
			if (a?.step === 'run' && b?.step === 'run' && t % 2 === 0) {
				expect(b.sides[1]).toMatchObject({ has: a.sides[0].has, done: a.sides[0].done });
				const real = p1(worlds[0]).pos[0] - a.at[0] + a.game.lane;
				far[0] = Math.max(far[0], Math.abs(b.friend!.pos[0] - b.at[0] - real));
			}
			if (a?.step === 'over' && b?.step === 'over') expect(a.winner).toBe(1 - b.winner!);
		}
		expect(worlds.map(saved)).toEqual(before);
		expect(far[0]).toBeLessThan(0.5);
		return { lanes: pages.map((p) => p.last('won')!.lane), says };
	}

	it.each(KINDS)('%s can be won on either computer, and both islands are as they were', (kind) => {
		const first = race(kind, [10, 70]);
		expect(first.lanes).toEqual([0, 1]);
		for (const lines of first.says)
			expect(lines.filter((l) => l.endsWith('Cheer'))).toHaveLength(1);
		expect(race(kind, [70, 10]).lanes).toEqual([1, 0]);
	});

	it.each(RoadKind.options)('the rally goes on the road of the one who asked: %s', (road) => {
		expect(race('rally', [10, 70], [0, 0], road).lanes).toEqual([0, 1]);
	});

	it('more stars are harder for that player only', () => {
		expect(race('tower', [10, 12], [2, 0]).lanes).toEqual([1, 0]);
	});
});
