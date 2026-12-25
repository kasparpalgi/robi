import { describe, expect, it } from 'vitest';
import { apply, type Command } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { beginIntro } from '../onboarding.ts';
import { newPlayer, playerOf } from '../players.ts';
import { hashWorld } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { become, hashWhole, readWhole, toWhole } from '../whole.ts';
import { drainEvents, emptyWorld, type GameEvent, type World } from '../world.ts';
import { RADIUS, newBall, roll } from './ball.ts';
import { GOAL, grass, lineOf, middleOf } from './field.ts';
import { isRobot, type Side } from './team.ts';

const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	return w;
};
const give = (w: World, cmd: Command, by = 'p1') => apply(w, cmd, undefined, by);
function add(w: World, ...ids: string[]) {
	const [x, y, z] = p1(w).pos;
	for (const [i, id] of ids.entries()) w.players.set(id, newPlayer([x + 1 + i, y, z]));
}
/** Ticks until `done`, with `each` before every tick. Returns how many. */
function until(w: World, done: () => boolean, each = () => {}, most = 12_000) {
	for (let i = 0; i < most; i++) {
		if (done()) return i;
		each();
		tick(w);
	}
	throw new Error(`not after ${most} ticks`);
}
const run = (w: World, ticks: number) => {
	for (let i = 0; i < ticks; i++) tick(w);
};
/** A child who only taps the ball, `slow` ticks after the last kick. */
function taps(w: World, by = 'p1', slow = 20) {
	let idle = 0;
	return () => {
		if (w.match?.mates.find((m) => m.id === by)?.runs) idle = 0;
		else if (++idle > slow) give(w, { t: 'kick' }, by);
	};
}
/** A match with the ball in play, and the robots out of the way. */
function alone(w = island()) {
	give(w, { t: 'startMatch' });
	until(w, () => w.match!.step === 'play');
	for (const m of w.match!.mates) if (isRobot(m.id)) m.rest = 10_000;
	return w.match!;
}
const sides = (w: World) =>
	([0, 1] as const).map((s) => w.match!.mates.filter((m) => m.side === s).map((m) => m.id));
/** The ball rolls over the line of the other side's goal. */
function score(w: World, side: Side) {
	const { ball, at } = w.match!;
	const [, y, z] = middleOf(at);
	const out = side ? -1 : 1;
	ball.pos = [lineOf(at, 1 - side) - out * 0.2, y + RADIUS, z];
	ball.v = [out * 8, 0, 0];
	until(w, () => w.match!.step !== 'play', undefined, 5);
}

describe('football', () => {
	it('a child who only taps wins most matches against the robots, in a minute or two', () => {
		let won = 0;
		for (let seed = 1; seed <= 12; seed++) {
			const w = island(seed);
			give(w, { t: 'startMatch' });
			const ticks = until(w, () => w.match!.step === 'over', taps(w));
			expect(ticks / 20).toBeLessThan(300);
			won += Number(w.match!.goals[0] === 3);
		}
		expect(won).toBeGreaterThan(6);
	});

	it('comes to an end also when the child does nothing', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		until(w, () => w.match!.step === 'over');
		expect(w.match!.goals[1]).toBe(3);
		until(w, () => w.match === null);
	});

	it('leaves the island exactly as it was, built things and jobs too', () => {
		for (const seed of [1, 7, 2026]) {
			const w = island(seed);
			run(w, 300);
			const [x, y, z] = p1(w).pos.map(Math.floor);
			for (let i = 0; i < 3; i++) give(w, { t: 'placeBlock', at: [x + 2, y + i, z], block: 3 });
			give(w, { t: 'assignTask', robot: 'kopp', task: { cap: 'move', args: { to: [x, y, z] } } });
			const [was, all] = [hashWorld(w), [w.time, w.nextId, [...w.objects.keys()].join()]];
			give(w, { t: 'startMatch' });
			expect(hashWorld(w)).toBe(was); // a save in the middle has the island, too
			until(
				w,
				() => w.match!.step === 'over',
				() => {
					taps(w, 'p1', 0)();
					expect(w.time).toBe(all[0]);
				}
			);
			expect(hashWorld(w)).toBe(was);
			until(w, () => w.match === null);
			expect(hashWorld(w)).toBe(was);
			expect([w.time, w.nextId, [...w.objects.keys()].join()]).toEqual(all);
			expect(give(w, { t: 'undo' }).ok).toBe(true); // the child's own tower
		}
	});

	it('counts to three, and says each goal and the end once', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		const seen: GameEvent[] = [];
		const was = [...p1(w).pos];
		give(w, { t: 'walkTo', at: w.match!.at });
		run(w, 40);
		expect(p1(w).pos[0]).toBe(was[0]); // nobody starts early
		until(
			w,
			() => w.match === null,
			() => (taps(w, 'p1', 0)(), seen.push(...drainEvents(w)))
		);
		seen.push(...drainEvents(w));
		expect(seen.flatMap((e) => (e.t === 'raceCount' ? [e.left] : []))).toEqual([3, 2, 1, 0]);
		const goals = seen.filter((e) => e.t === 'goal');
		expect(goals.length).toBeGreaterThanOrEqual(3);
		expect(goals.filter((e) => e.won)).toHaveLength(1);
		const lines = seen.flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));
		expect(lines[0]).toBe('kopp.ballStart');
		expect(lines.filter((l) => l === 'kopp.ballOver')).toHaveLength(1);
		expect(seen.at(-1)).toEqual({ t: 'matchOver' });
	});

	it('at the end both sides hop for joy', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		add(w, 'p2');
		until(w, () => w.match!.step === 'play');
		w.match!.goals = [2, 0];
		score(w, 0);
		expect(w.match!.step).toBe('over');
		const high = new Set<string>();
		for (let i = 0; i < 60; i++) {
			tick(w);
			const floor = w.match!.at[1];
			for (const [id, p] of w.players) if (p.pos[1] > floor + 0.5) high.add(id);
			for (const r of w.robots) if (r.pos[1] > floor + 0.5) high.add(r.id);
		}
		for (const { id } of w.match!.mates) expect(high).toContain(id);
		expect(give(w, { t: 'startMatch' }).ok).toBe(true); // 🔁
		expect(w.match).toMatchObject({ step: 'count', goals: [0, 0] });
	});

	it('refuses what would change the island, and what does not fit', () => {
		const w = island();
		expect(give(w, { t: 'kick' })).toEqual({ ok: false, reason: 'notPlaying' });
		expect(give(w, { t: 'leaveMatch' })).toEqual({ ok: false, reason: 'notPlaying' });
		give(w, { t: 'startMatch' });
		for (const cmd of [
			{ t: 'startMatch' },
			{ t: 'undo' },
			{ t: 'placeBlock', at: [5, 9, 5], block: 1 },
			{ t: 'stopRobots' },
			{ t: 'startQuest' },
			{ t: 'startFind' },
			{ t: 'startRace', kind: 'tower', level: 0 }
		] satisfies Command[])
			expect(give(w, cmd), cmd.t).toEqual({ ok: false, reason: 'playing' });
		const fresh = island();
		beginIntro(fresh);
		expect(give(fresh, { t: 'startMatch' })).toEqual({ ok: false, reason: 'notYet' });
	});

	it('the adventure waits meanwhile, and bedtime ends the match', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		run(w, 40);
		const quest = JSON.stringify(w.quest);
		p1(w).jam = 50;
		give(w, { t: 'startMatch' });
		run(w, 200);
		expect(p1(w).jam).toBe(50);
		give(w, { t: 'leaveMatch' });
		expect(JSON.stringify(w.quest)).toBe(quest);
		give(w, { t: 'startMatch' });
		give(w, { t: 'bedtime' });
		expect(w.match).toBeNull();
	});
});

describe('the sides', () => {
	it('robots take the free places', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		expect(sides(w)).toEqual([
			['p1', 'kopp'],
			['tilk', 'piilu']
		]);
		give(w, { t: 'leaveMatch' });
		add(w, 'p2', 'p3', 'p4');
		give(w, { t: 'startMatch' });
		expect(sides(w)).toEqual([
			['p1', 'p3', 'kopp'],
			['p2', 'p4', 'tilk']
		]);
	});

	it('a side that is behind gets one more robot, but nobody plays against three alone', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		until(w, () => w.match!.step === 'play');
		score(w, 1);
		until(w, () => w.match!.step === 'play');
		expect(sides(w).map((s) => s.length)).toEqual([3, 1]);
		score(w, 0);
		until(w, () => w.match!.step === 'play');
		expect(sides(w).map((s) => s.length)).toEqual([2, 2]);
		score(w, 0);
		until(w, () => w.match!.step === 'play');
		expect(sides(w).map((s) => s.length)).toEqual([2, 2]);

		const two = island();
		add(two, 'p2');
		give(two, { t: 'startMatch' });
		expect(sides(two).map((s) => s.length)).toEqual([2, 2]); // and one robot looks on
		until(two, () => two.match!.step === 'play');
		score(two, 0);
		until(two, () => two.match!.step === 'play');
		expect(sides(two).map((s) => s.length)).toEqual([2, 3]);
	});

	it('somebody may come, go and come back in the middle', () => {
		const w = island();
		give(w, { t: 'startMatch' });
		until(w, () => w.match!.step === 'play');
		give(w, { t: 'join', look: 1, color: 2 }, 'p2');
		run(w, 5);
		expect(sides(w)[1]).toContain('p2');
		const { min, max } = grass(w.match!.at);
		const { pos } = playerOf(w, 'p2');
		expect(pos[0] > min[0] && pos[0] < max[0] && pos[2] > min[2] && pos[2] < max[2]).toBe(true);
		give(w, { t: 'away', away: true });
		run(w, 5);
		expect(w.match!.mates.some((m) => m.id === 'p1')).toBe(false);
		give(w, { t: 'away', away: false });
		run(w, 5);
		expect(sides(w)[0]).toContain('p1');
		give(w, { t: 'wear', hat: 0 }, 'p2');
		give(w, { t: 'away', away: true });
		give(w, { t: 'leaveMatch' }, 'p2'); // the one who began it is away
		expect(w.match).toBeNull();
		expect(p1(w).away).toBe(true); // still
		expect(playerOf(w, 'p2').avatar).toEqual({ look: 1, color: 2 });
		give(w, { t: 'away', away: false });
		give(w, { t: 'startMatch' });
		expect(give(w, { t: 'leaveMatch' }, 'p2')).toEqual({ ok: false, reason: 'notYours' });
		give(w, { t: 'part' }, 'p2');
		run(w, 5);
		give(w, { t: 'leaveMatch' });
		expect(w.players.has('p2')).toBe(false);
	});
});

describe('the ball', () => {
	const at = [10, 3, 10] as const;
	it('rolls, slows down and stops, and never leaves the field', () => {
		const { min, max } = grass([...at]);
		for (let i = 0; i < 40; i++) {
			const ball = newBall([...at]);
			ball.v = [(i % 7) * 3 - 9, i % 4, ((i * 5) % 11) * 2 - 10];
			for (let t = 0; t < 400; t++) {
				roll(ball, [...at]);
				expect(ball.pos[2] - RADIUS).toBeGreaterThanOrEqual(min[2] - 1e-9);
				expect(ball.pos[2] + RADIUS).toBeLessThanOrEqual(max[2] + 1e-9);
				expect(ball.pos[0]).toBeGreaterThan(min[0] - 1);
				expect(ball.pos[0]).toBeLessThan(max[0] + 1);
				expect(ball.pos[1]).toBeGreaterThanOrEqual(at[1] + RADIUS - 1e-9);
			}
			expect(ball.v).toEqual([0, 0, 0].map((v, k) => (Object.is(ball.v[k], -0) ? -0 : v)));
		}
	});

	it('is a goal between the posts, and bounces beside them', () => {
		const shoot = (z: number) => {
			const ball = newBall([...at]);
			ball.pos[2] += z;
			ball.v = [14, 0, 0];
			for (let t = 0; t < 60; t++) {
				const { hit, goal } = roll(ball, [...at]);
				if (hit || goal !== null) return goal;
			}
		};
		const w = island();
		give(w, { t: 'startMatch' });
		until(w, () => w.match!.step === 'play');
		score(w, 1);
		run(w, 40);
		expect(w.match!.step).toBe('goal');
		expect(w.match!.ball.pos[0]).toBeLessThan(lineOf(w.match!.at, 0)); // the net holds it
		expect(shoot(0)).toBe(1);
		expect(shoot(GOAL / 2 - 0.5)).toBe(1);
		expect(shoot(GOAL / 2 + 0.5)).toBeNull();
	});

	it('goes where a player with the keys runs, and bounces off one who stands', () => {
		const w = island();
		const match = alone(w);
		const [x, y, z] = middleOf(match.at);
		p1(w).pos = [x, y, z + 2];
		until(
			w,
			() => match.ball.v[2] < -5,
			() => give(w, { t: 'steer', x: 0, z: -1, jump: false })
		);
		give(w, { t: 'steer', x: 0, z: 0, jump: false });
		match.ball.pos = [x - 3, y + RADIUS, z];
		match.ball.v = [6, 0, 0];
		match.ball.off = 0;
		p1(w).pos = [x, y, z];
		run(w, 20);
		expect(match.ball.v[0]).toBeLessThan(0);
	});

	it('a tap elsewhere, or the keys, stop the run to the ball', () => {
		const w = island();
		const match = alone(w);
		const me = match.mates.find((m) => m.id === 'p1')!;
		const corner = grass(match.at).min;
		match.ball.pos[0] += 5;
		give(w, { t: 'kick' });
		expect(me.runs).toBe(true);
		give(w, { t: 'walkTo', at: corner });
		expect(me.runs).toBe(false);
		until(w, () => !p1(w).path.length);
		expect(p1(w).pos.map(Math.floor)).toEqual(corner);
		give(w, { t: 'walkTo', at: [match.at[0], match.at[1] + 1, match.at[2]] }); // the wall
		run(w, 30);
		expect(p1(w).pos.map(Math.floor)).toEqual(corner);
		give(w, { t: 'kick' });
		give(w, { t: 'steer', x: 1, z: 0, jump: true });
		tick(w);
		expect(me.runs).toBe(false);
	});
});

describe('on a shared island', () => {
	it('every page has the same ball through a whole match, also one that comes in the middle', () => {
		const [a, b] = [island(), island()];
		const c = emptyWorld(0);
		const before = hashWorld(a);
		for (const w of [a, b]) add(w, 'p2');
		const pages = [a, b];
		const tap = new Map([a, b, c].map((w) => [w, [taps(w, 'p1', 25), taps(w, 'p2', 40)]]));
		for (const w of pages) give(w, { t: 'startMatch' }, 'p2');
		let ticks = 0;
		while (a.match) {
			if (++ticks === 150) {
				become(c, readWhole(toWhole(a)));
				tap.set(
					c,
					tap.get(a)!.map((_, i) => taps(c, i ? 'p2' : 'p1', i ? 40 : 25))
				);
				for (const w of pages) for (const p of w.match!.mates) p.runs = false;
				for (const p of c.match!.mates) p.runs = false;
				for (const w of pages) tap.set(w, [taps(w, 'p1', 25), taps(w, 'p2', 40)]);
				pages.push(c);
			}
			for (const w of pages) {
				tap.get(w)!.forEach((go) => go());
				tick(w);
			}
			for (const w of pages) expect(w.match?.ball).toEqual(a.match?.ball);
			if (ticks % 100 === 0) for (const w of pages) expect(hashWhole(w)).toBe(hashWhole(a));
		}
		expect(ticks).toBeGreaterThan(400);
		expect(pages).toHaveLength(3);
		for (const w of pages) expect(hashWhole(w)).toBe(hashWhole(a));
		for (const w of pages) w.players.delete('p2');
		for (const w of pages) expect(hashWorld(w)).toBe(before);
	});
});
