import { describe, expect, it } from 'vitest';
import { parseSave, type RaceKind, type Vec3 } from '#lib/shared/save.ts';
import { Garage, RoadKind, keepBest } from '#lib/shared/garage.ts';
import { LEVELS } from './challenge.ts';
import { apply } from './commands.ts';
import { cellIn, findCourse, laneBox, widthOf } from './course.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { beginIntro } from './onboarding.ts';
import { cellOf } from './path.ts';
import { goalOf } from './race.ts';
import { GAMES, KINDS } from './races/index.ts';
import { ROADS } from './races/roads.ts';
import { placeIn } from './races/run.ts';
import { load, toSave } from './serialize.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { blockAt, buildingBlock, drainEvents, type World } from './world.ts';
import { p1 } from './testing.ts';

const island = () => {
	const w = createWorld(2026);
	wake(w);
	for (let i = 0; i < 40; i++) step(w, TICK_SECONDS); // the avatar stands, and the robots are at work
	drainEvents(w);
	return w;
};
/** Everything a save holds. */
const saved = (w: World) => JSON.stringify(toSave(w, ''));
const start = (w: World, kind: RaceKind = 'tower', level = 0, road?: RoadKind) => {
	expect(apply(w, { t: 'startRace', kind, level, road })).toEqual({ ok: true, undo: [] });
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
		const [x, y, z] = p1(w).pos;
		const [gx, , gz] = goalOf(race, 0);
		const d = Math.hypot(gx - x, gz - z);
		const go = t - turned >= slow;
		const wall = blockAt(w, Math.floor(x), Math.floor(y), Math.floor(z + Math.sign(gz - z) * 0.9));
		const jump = jumps && go && wall !== 0 && d > 2;
		apply(w, { t: 'steer', x: go ? (gx - x) / d : 0, z: go ? (gz - z) / d : 0, jump });
	};
}

/** Only taps, every `every` ticks: in the tower race on top of the pile or in front of the tower. */
const taps =
	(every: number): Player =>
	(w, t) => {
		if (t % every) return;
		const { kind, sides } = w.race!;
		const [x, y, z] = cellOf(goalOf(w.race!, 0));
		const tower: Vec3 = sides[0].has ? [x, y, z + 1] : [x, y + 1, z];
		apply(w, { t: 'walkTo', at: kind === 'tower' ? tower : [x, y, z] });
	};
/** Taps where the hand points, but thinks for `slow` ticks each time that is somewhere new. */
const thinker = (slow: number): Player => {
	const tap = taps(1);
	let goal = '';
	let from = 0;
	return (w, t) => {
		const now = goalOf(w.race!, 0).join();
		if (now !== goal) [goal, from] = [now, t];
		if (t - from >= slow && (t - from) % 6 === 0) tap(w, t);
	};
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

describe('a race against a robot', () => {
	it('counts down before anyone may run', () => {
		const w = island();
		start(w);
		const from = [...p1(w).pos];
		const left: number[] = [];
		while (w.race!.step === 'count') {
			apply(w, { t: 'steer', x: 0, z: -1, jump: false });
			step(w, TICK_SECONDS);
			left.push(...drainEvents(w).flatMap((e) => (e.t === 'raceCount' ? [e.left] : [])));
			if (w.race!.step === 'count') expect(p1(w).pos[2]).toBe(from[2]);
		}
		expect(left).toEqual([3, 2, 1, 0]);
	});

	it.each<[RaceKind, string, Player, RoadKind?]>([
		['tower', 'the keys', keys(0)],
		['tower', 'only taps', taps(10)],
		['carrots', 'only taps', taps(10)],
		['chest', 'the keys', keys(0)],
		['chest', 'only taps', taps(10)],
		['boat', 'only taps', taps(10)],
		['rally', 'the keys', keys(0)],
		['rally', 'only taps', taps(10)],
		['rally', 'the keys on snow', keys(0), 'snow'],
		['rally', 'only taps on snow', taps(10), 'snow'],
		['rally', 'the keys in the desert', keys(0), 'desert'],
		['rally', 'only taps in the desert', taps(10), 'desert']
	])('%s is won with %s, and the island is as it was', (kind, _, player, road) => {
		const w = island();
		const before = saved(w);
		start(w, kind, 0, road);
		expect(saved(w)).toBe(before); // a save in the middle has no race in it
		expect(play(w, player).won).toBe(true);
		expect(w.objects.has('race-flag')).toBe(true);
		expect(said(w)).toContain(`${GAMES[kind].lines}Won`);
		for (const k of KINDS)
			expect(w.challenge[k]).toMatchObject({ won: k === kind ? 1 : 0, losses: 0 });
		for (let i = 0; w.race; i++) {
			expect(i).toBeLessThan(200); // the course goes away by itself
			step(w, TICK_SECONDS);
		}
		expect(saved(w)).toBe(before);
		expect([...w.objects.keys()].filter((id) => id.startsWith('race-'))).toEqual([]);
	});

	it.each(KINDS)('%s is lost by a child who does nothing, and starts again at once', (kind) => {
		const w = island();
		const before = saved(w);
		start(w, kind);
		expect(play(w, idle).won).toBe(false);
		const over = w.events.filter((e) => e.t === 'raceOver');
		expect(said(w)).toContain(`${GAMES[kind].lines}Lost`);
		expect(w.challenge[kind]).toMatchObject({ won: 0, losses: 1 });
		expect(over).toEqual([{ t: 'raceOver', kind, level: 0, won: false }]); // the child's profile hears of it
		start(w, kind); // 🔁
		expect(w.race).toMatchObject({ kind, step: 'count', winner: null, level: 0 });
		expect(w.race!.sides.map((s) => s.done)).toEqual([0, 0]);
		leave(w);
		expect(saved(w)).toBe(before);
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
		const tower = cellIn(w.race!, 0, 0, 1);
		const tap = () => {
			apply(w, { t: 'walkTo', at: [tower[0], tower[1], tower[2] + 1] });
			for (let i = 0; i < 60; i++) step(w, TICK_SECONDS);
			return p1(w).pos[2] - w.race!.at[2];
		};
		p1(w).pos = [tower[0] + 0.5, tower[1], w.race!.at[2] + 9.5]; // three cells from the step
		expect(tap()).toBeGreaterThan(7);
		expect(tap()).toBeLessThan(3);
	});
});

describe('what each race trains', () => {
	it('the walls hold a child who jumps', () => {
		const w = island();
		start(w, 'chest');
		for (let i = 0; i < 200; i++) {
			apply(w, { t: 'steer', x: 1, z: 0.5, jump: true });
			step(w, TICK_SECONDS);
		}
		const { max } = laneBox(w.race!, 0);
		expect(p1(w).pos[0]).toBeLessThan(max[0]);
		expect(p1(w).pos[2]).toBeLessThan(max[2]);
	});

	it('every carrot bed can be reached by tapping it, along the ground', () => {
		const w = island();
		start(w, 'carrots');
		w.race!.sides[0].goal = 11; // each bed twice
		w.race!.speed = 0;
		const jumped: number[] = [];
		const tap = taps(10);
		const { won } = play(w, (w, t) => {
			tap(w, t);
			jumped.push(p1(w).pos[1] - w.race!.at[1]);
		});
		expect(won).toBe(true);
		expect(Math.max(...jumped)).toBeLessThan(0.01);
	});

	it('of the two gates one is always shut, and none shuts on a runner', () => {
		const w = island();
		start(w, 'chest', 2);
		const gates = () => [4, 8].map((dz) => blockAt(w, ...cellIn(w.race!, 0, 0, dz)) !== 0);
		const seen = new Set<string>();
		play(w, (w, t) => {
			seen.add(gates().join());
			if (t < 200) return;
			const [x, y, z] = cellIn(w.race!, 0, 0, 8);
			p1(w).pos = [x + 0.5, y, z + 0.5]; // stands in the near gate
			if (t > 260) expect(gates()[1]).toBe(false);
			expect(p1(w).pos[1]).toBe(y);
		});
		expect([...seen].slice(0, 2).sort()).toEqual(['false,true', 'true,false']);
	});
});

describe('the speedboats', () => {
	const out = (level = 0) => {
		const w = island();
		start(w, 'boat', level);
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		w.race!.speed = 0;
		drainEvents(w);
		return w;
	};
	const bumps = (w: World) => drainEvents(w).flatMap((e) => (e.t === 'raceBump' ? [e] : []));

	it('rocks stop a boat, and it cannot jump over them', () => {
		const w = out();
		for (let i = 0; i < 60; i++) {
			apply(w, { t: 'steer', x: 0, z: -1, jump: true });
			step(w, TICK_SECONDS);
			expect(p1(w).pos[1]).toBe(w.race!.at[1]);
		}
		expect(p1(w).pos[2] - w.race!.at[2]).toBeCloseTo(13.3, 5); // the rock at 12
	});

	it('Jassu catches a boat that waits for him: it spins, goes on, and he plays with the other one', () => {
		const w = out();
		const race = w.race!;
		const [x, y, z] = cellIn(race, 0, 0, 8);
		p1(w).pos = [x + 0.5, y, z + 0.5];
		const met = () => {
			for (let i = 0; i < 400; i++) {
				step(w, TICK_SECONDS);
				const [bump] = bumps(w);
				if (bump) return bump;
			}
		};
		expect(met()).toEqual({ t: 'raceBump', lane: 0, by: 'jassu' });
		const from = [...p1(w).pos];
		const go = (ticks: number) => {
			for (let i = 0; i < ticks; i++) {
				apply(w, { t: 'steer', x: 0, z: 1, jump: false });
				step(w, TICK_SECONDS);
			}
		};
		go(15);
		expect(p1(w).pos).toEqual(from);
		expect(race.dog!.lane).toBe(1);
		go(20);
		expect(p1(w).pos[2]).toBeGreaterThan(from[2]);
	});

	it('he stays between the rocks, and is in both lanes as long', () => {
		const w = out(2);
		const lanes = [0, 0];
		for (let i = 0; i < 700; i++) {
			step(w, TICK_SECONDS);
			const { pos, lane } = w.race!.dog!;
			lanes[lane]++;
			expect(pos[2] - w.race!.at[2]).toBeGreaterThanOrEqual(6.5);
			expect(pos[2] - w.race!.at[2]).toBeLessThanOrEqual(9.5);
		}
		expect(Math.abs(lanes[0] - lanes[1])).toBeLessThan(80);
	});

	it('the log bumps a boat too, and only for a moment', () => {
		const w = out();
		const [x, y, z] = cellIn(w.race!, 0, 0, 10);
		p1(w).pos = [x + 0.5, y, z + 0.5];
		for (let i = 0; i < 60; i++) step(w, TICK_SECONDS);
		expect(bumps(w)[0]).toEqual({ t: 'raceBump', lane: 0, by: 'log' });
	});
});

describe('the rally', () => {
	const out = (road: RoadKind = 'forest') => {
		const w = island();
		start(w, 'rally', 0, road);
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		w.race!.speed = 0;
		drainEvents(w);
		return w;
	};
	/** Puts the child's car on the road, `off` its middle and `dz` from the far end. */
	const put = (w: World, off: number, dz: number) => {
		const [x, y, z] = cellIn(w.race!, 0, off, 0);
		p1(w).pos = [x + 0.5, y, z + dz];
	};
	/** Drives towards the far end (or home). Returns how far it got, and what happened on the way. */
	const drive = (w: World, ticks: number, z = -1) => {
		const from = p1(w).pos[2];
		for (let i = 0; i < ticks; i++) {
			apply(w, { t: 'steer', x: 0, z, jump: false });
			step(w, TICK_SECONDS);
		}
		const tricks = drainEvents(w).flatMap((e) => (e.t === 'raceTrick' ? [e.trick] : []));
		return { blocks: Math.abs(p1(w).pos[2] - from), tricks };
	};

	it('the mud makes a car slow, and the arrows beside it push', () => {
		const w = out();
		put(w, 0, 36);
		expect(drive(w, 10)).toEqual({ blocks: expect.closeTo(3.5, 3), tricks: [] });
		put(w, 0, 27.9);
		const mud = drive(w, 10);
		expect(mud).toEqual({ blocks: expect.closeTo(1.75, 3), tricks: ['mud'] });
		put(w, -3, 26.9);
		const push = drive(w, 10);
		expect(push.tricks).toEqual(['push']);
		expect(push.blocks).toBeGreaterThan(4.5);
		put(w, 0, 36);
		w.race!.sides[0].push = 0;
		expect(drive(w, 10).blocks).toBeCloseTo(3.5, 3); // and then it goes as before
	});

	it.each([-1, 1])('the hump throws a car up, and it lands on the road (%d)', (way) => {
		const w = out();
		put(w, 0, 12.5 - way * 2);
		const ground = w.race!.at[1];
		let high = 0;
		const tricks: string[] = [];
		for (let i = 0; i < 30; i++) {
			tricks.push(...drive(w, 1, way).tricks);
			high = Math.max(high, p1(w).pos[1] - ground);
		}
		expect(tricks).toEqual(['jump']);
		expect(high).toBeGreaterThan(1.2);
		expect(p1(w).pos[1]).toBe(ground);
	});

	it('a car that stands on the hump stays there, and a tap in the air is heard', () => {
		const w = out();
		put(w, 0, 12.5);
		for (let i = 0; i < 20; i++) step(w, TICK_SECONDS);
		expect(p1(w).pos[1]).toBe(w.race!.at[1]);
		put(w, 0, 14);
		drive(w, 8);
		apply(w, { t: 'steer', x: 0, z: 0, jump: false });
		expect(p1(w).pos[1]).toBeGreaterThan(w.race!.at[1]);
		const to = cellIn(w.race!, 0, 0, 4);
		apply(w, { t: 'walkTo', at: to });
		for (let i = 0; i < 60; i++) step(w, TICK_SECONDS);
		expect(cellOf(p1(w).pos)).toEqual(to);
	});

	it('only the next gate counts, and the last one of a lap is the finish', () => {
		const w = out();
		const side = w.race!.sides[0];
		const at = (dz: number) => (put(w, 0, dz + 0.5), step(w, TICK_SECONDS), side.done);
		expect([18, 4, 46].map(at)).toEqual([0, 0, 0]);
		expect([32, 18, 4, 18, 32].map(at)).toEqual([1, 2, 3, 4, 5]);
		expect(w.race!.step).toBe('run');
		expect(at(46)).toBe(6);
		expect(w.race).toMatchObject({ step: 'over', winner: 0 });
	});

	it('Kopp flies over the hump too, and drives through the same mud', () => {
		const w = out();
		w.race!.speed = 5;
		const kopp = w.robots.find((r) => r.id === 'kopp')!;
		const heights = new Set<number>();
		const tricks: string[] = [];
		for (let i = 0; i < 300; i++) {
			step(w, TICK_SECONDS);
			heights.add(Math.round((kopp.pos[1] - w.race!.at[1]) * 10) / 10);
			for (const e of drainEvents(w)) if (e.t === 'raceTrick' && e.lane === 1) tricks.push(e.trick);
		}
		expect(Math.max(...heights)).toBeCloseTo(1.8, 1);
		expect(tricks).toEqual(['mud', 'jump', 'jump']);
	});
});

describe('the roads of the rally', () => {
	const RUNNER = { look: 1, color: 1, level: 0, goal: 6 };

	it.each(RoadKind.options)('%s: a lap is six gates, and nothing stands in the middle', (road) => {
		const { gates, walls, hump } = ROADS[road];
		expect(gates).toHaveLength(6);
		expect(walls.filter((w) => w.from <= 0 && w.to >= 0)).toEqual([]);
		expect(gates.filter((g) => Math.abs(g + 0.5 - hump) < 2)).toEqual([]);
	});

	it('a car slides on the ice: it neither stops nor turns at once', () => {
		const w = island();
		start(w, 'rally', 0, 'snow');
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		const drive = (x: number, z: number, ticks: number) => {
			const [fx, , fz] = p1(w).pos;
			for (let i = 0; i < ticks; i++) {
				apply(w, { t: 'steer', x, z, jump: false });
				step(w, TICK_SECONDS);
			}
			return [p1(w).pos[0] - fx, p1(w).pos[2] - fz];
		};
		const [x, y, z] = cellIn(w.race!, 0, 0, 0);
		p1(w).pos = [x + 0.5, y, z + 32];
		drive(0, -1, 7); // on to the ice at full speed
		expect(drive(0, 0, 4)[1]).toBeLessThan(-0.7); // it lets go, and goes on
		p1(w).pos = [x + 0.5, y, z + 32.4];
		drive(0, -1, 8);
		const [right, on] = drive(1, 0, 4);
		expect(on).toBeLessThan(-0.7);
		expect(right).toBeLessThan(0.6); // 0.84 where the ground is as slow, and not slippery
		p1(w).pos = [x + 0.5, y, z + 40];
		drive(0, -1, 4);
		expect(drive(0, 0, 4)[1]).toBeCloseTo(0, 5); // on snow it stands at once
	});

	it('the bridge holds a car that steers off it', () => {
		const w = island();
		start(w, 'rally', 0, 'desert');
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		const [x, y, z] = cellIn(w.race!, 0, 0, 0);
		p1(w).pos = [x + 0.5, y, z + 28];
		for (let i = 0; i < 40; i++) {
			apply(w, { t: 'steer', x: 1, z: 0, jump: false });
			step(w, TICK_SECONDS);
		}
		expect(p1(w).pos[0] - x).toBeLessThan(2);
	});

	it('a cone flies once, and stands there again later. 📯 honks, and nothing jumps', () => {
		const w = island();
		start(w, 'rally');
		while (w.race!.step === 'count') step(w, TICK_SECONDS);
		w.race!.speed = 0;
		drainEvents(w);
		const [off, row] = ROADS.forest.cones[0];
		const [x, y, z] = cellIn(w.race!, 0, off, row);
		p1(w).pos = [x + 0.5, y, z + 0.5];
		const tricks = (ticks: number, jump: boolean) => {
			for (let i = 0; i < ticks; i++) {
				apply(w, { t: 'steer', x: 0, z: 0, jump });
				step(w, TICK_SECONDS);
				expect(p1(w).pos[1]).toBe(y);
			}
			return drainEvents(w).flatMap((e) => (e.t === 'raceTrick' ? [[e.trick, e.cone]] : []));
		};
		expect(tricks(50, false)).toEqual([['cone', 0]]);
		expect(tricks(60, false)).toEqual([['cone', 0]]);
		p1(w).pos = [x + 2.5, y, z + 6.5];
		expect(tricks(20, true)).toEqual([
			['horn', undefined],
			['horn', undefined]
		]);
	});

	it('each car is the one that was chosen: the child has its own, Kopp another colour, and a friend what it says', () => {
		const w = island();
		w.garage.car = { kind: 'truck', color: 2 };
		start(w, 'rally');
		expect(w.race!.cars).toEqual([
			{ kind: 'truck', color: 2 },
			{ kind: 'buggy', color: 6 }
		]);
		const car = { kind: 'racer', color: 9 } as const;
		w.garage.road = 'snow';
		const friend = { ...RUNNER, car };
		apply(w, { t: 'startRace', kind: 'rally', level: 0, friend, road: 'desert' });
		expect(w.race).toMatchObject({ road: 'desert', cars: [{ kind: 'truck' }, car] });
		start(w, 'rally');
		expect(w.race!.road).toBe('snow'); // where nobody else says, the child's own
	});

	it('the own run is written down, and drives the same way the next time', () => {
		const w = island();
		start(w, 'rally');
		const real: number[][] = [];
		const tap = taps(10);
		const { won } = play(w, (w, t) => {
			tap(w, t);
			real[w.race!.wait] = p1(w).pos.map((v, i) => v - w.race!.at[i]);
		});
		expect(won).toBe(true);
		const { run } = w.race!;
		for (const t of [4, 56, 132, 200]) {
			const { x, z } = placeIn(run, t)!; // after so many ticks
			expect(Math.hypot(x - real[t][0], z - real[t][2])).toBeLessThan(0.1);
		}
		expect(placeIn(run, 0)!.way).toBe(-1);
		expect(placeIn(run, 1e5)).toBeNull();
		keepBest(w.garage, 'snow', 1, run);
		keepBest(w.garage, 'snow', 1, [...run, 1, 1]); // slower
		expect(w.garage.best.snow).toEqual([[], run, []]);
		keepBest(w.garage, 'snow', 1, run.slice(0, 8));
		expect(w.garage.best.snow![1]).toHaveLength(8);
		expect(Garage.parse(w.garage)).toEqual(w.garage); // as it is saved
	});
});

describe('how hard it is', () => {
	// The best a runner can do, someone who thinks half a second at every turn, and a small child.
	const [perfect, quick, small] = [0, 10, 50];

	const wins = (kind: RaceKind, level: number, slow: number, road?: RoadKind) => {
		const w = island();
		start(w, kind, level, road);
		return play(w, kind === 'tower' ? keys(slow) : thinker(slow)).won;
	};

	it.each<[RaceKind, RoadKind?]>([
		...KINDS.map((kind): [RaceKind] => [kind]),
		['rally', 'snow'],
		['rally', 'desert']
	])('%s %s: ⭐ for a slow child, ⭐⭐ takes some skill, ⭐⭐⭐ all of it', (kind, road) => {
		expect(wins(kind, 0, small, road)).toBe(true);
		expect([quick, small].map((slow) => wins(kind, 1, slow, road))).toEqual([true, false]);
		expect([perfect, quick].map((slow) => wins(kind, 2, slow, road))).toEqual([true, false]);
	});

	it('any number of stars can be played at once, and only a real race starts', () => {
		const w = island();
		for (const level of [-1, 3, 0.5, NaN])
			expect(apply(w, { t: 'startRace', kind: 'tower', level }).ok).toBe(false);
		const kind = 'toString' as RaceKind;
		expect(apply(w, { t: 'startRace', kind, level: 0 })).toEqual({
			ok: false,
			reason: 'unknownRace'
		});
		expect(w.race).toBeNull();
		start(w, 'chest', 2);
		play(w, thinker(perfect));
		expect(w.challenge.chest.won).toBe(3);
		start(w, 'chest', 0);
		play(w, thinker(perfect));
		expect(w.challenge.chest.won).toBe(3); // stars are never lost
	});

	it('gets easier after two losses in a row, until the child wins, and then a step harder again', () => {
		const w = island();
		const speeds: number[] = [];
		const race = (player: Player) => {
			start(w, 'tower', 1);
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
		expect(w.challenge.tower.ease[0]).toBe(0); // the other stars and races stay as they were
		expect(w.challenge.chest.ease).toEqual([0, 0, 0]);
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
	const halfway = (w: World, kind: RaceKind = 'tower') => {
		start(w, kind, 2);
		const player = thinker(0);
		for (let t = 0; t < 200; t++) {
			if (w.race!.step === 'run') player(w, t);
			step(w, TICK_SECONDS);
		}
		expect(w.race!.sides[0].done).toBeGreaterThan(0);
	};

	it.each(KINDS)('%s: ✖ puts a full island back, and everyone where they were', (kind) => {
		const w = full();
		const before = saved(w);
		const undo = w.undo.length;
		const [blocks, order] = [w.blocks.slice(), [...w.objects.keys()]];
		const robots = structuredClone(w.robots);
		halfway(w, kind);
		const width = widthOf(GAMES[kind]);
		const under = [...Array(width * GAMES[kind].depth).keys()].filter((i) => {
			const [x, y, z] = w.race!.at;
			return blocks[x + (i % width) + 64 * (z + Math.floor(i / width) + 64 * Math.max(y, 4))];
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
		expect(w.challenge[kind].losses).toBe(0); // leaving is not losing
	});

	it.each(KINDS)('%s: a reload in the middle has the island without the race', (kind) => {
		const w = full();
		const before = saved(w);
		halfway(w, kind);
		const again = load(JSON.parse(JSON.stringify(toSave(w, ''))));
		expect(again.race).toBeNull();
		expect(saved(again)).toBe(before);
	});

	it('a save from when there was only the tower keeps its stars', () => {
		const old = JSON.parse(JSON.stringify(toSave(island(), '')));
		old.challenge = { level: 1, won: 2, losses: 1, ease: [0, 3, 0] };
		expect(parseSave(old).challenge).toMatchObject({
			tower: { won: 2, losses: 1, ease: [0, 3, 0] },
			carrots: { won: 0 },
			chest: { won: 0 }
		});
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
		expect(apply(w, { t: 'startRace', kind: 'tower', level: 0 })).toEqual({
			ok: false,
			reason: 'notYet'
		});
	});

	it('the course is near the avatar and clear of what was built, when there is room', () => {
		for (const seed of [1, 7, 2026, 99, 12345]) {
			const w = createWorld(seed);
			wake(w);
			for (const game of Object.values(GAMES)) {
				const [x, y, z] = findCourse(w, { width: widthOf(game), depth: game.depth }, p1(w).pos);
				const far = Math.hypot(x + widthOf(game) / 2 - 32, z + game.depth / 2 - 32);
				expect(far, `seed ${seed}`).toBeLessThan(25);
				expect(y).toBe(3); // the meadow
			}
		}
	});
});
