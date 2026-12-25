import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { apply, type Command } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { beginIntro } from '../onboarding.ts';
import { cellOf } from '../path.ts';
import { newPlayer, playerOf } from '../players.ts';
import { groundAt } from '../robots/walk.ts';
import { load, toSave } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { become, hashWhole, readWhole, toWhole } from '../whole.ts';
import { drainEvents, emptyWorld, type GameEvent, type World } from '../world.ts';
import { HATS } from './hats.ts';
import { CROUCH, HOP, SPLAT, STUCK } from './king.ts';

const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	return w;
};
const give = (w: World, cmd: Command, by = 'p1') => apply(w, cmd, undefined, by);
const second = (w: World) => {
	const [x, y, z] = p1(w).pos;
	w.players.set('p2', newPlayer([x + 2, y, z]));
	return playerOf(w, 'p2');
};
/** Ticks until `done`, with `each` before every tick. Returns how many. */
function until(w: World, done: () => boolean, each = () => {}, most = 12_000) {
	for (let i = 0; i < most; i++) {
		if (done()) return i;
		each();
		tick(w);
	}
	throw new Error(`not after ${most} ticks`);
}
/** A child who only presses 💦, as soon as nothing is being washed. */
const presses =
	(w: World, by = 'p1') =>
	() => {
		const p = playerOf(w, by);
		if (!p.wash && !p.jam) give(w, { t: 'wash' }, by);
	};
/** Straight to the king: the animals have one squirt left. */
function toKing(w: World) {
	give(w, { t: 'startQuest' });
	for (const a of w.quest!.animals) a.jam = 0;
	until(w, () => w.quest!.king !== null);
	return w.quest!.king!;
}
const place = (w: World, x: number, z: number): [number, number, number] => [
	x + 0.5,
	groundAt(w, x, z),
	z + 0.5
];

describe('the adventure with the animals in jam', () => {
	it('hides four animals in jam, far from each other, and stars that can all be reached', () => {
		for (const seed of [1, 7, 2026]) {
			const w = island(seed);
			expect(give(w, { t: 'startQuest' }).ok).toBe(true);
			const { animals, stars, step } = w.quest!;
			expect(step).toBe('find');
			expect(new Set(animals.map((a) => a.kind)).size).toBe(4);
			for (const [i, a] of animals.entries())
				for (const b of animals.slice(i + 1))
					expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2])).toBeGreaterThan(8);
			expect(stars.length).toBeGreaterThanOrEqual(9);
			for (const { at } of stars) {
				give(w, { t: 'walkTo', at });
				expect(p1(w).path.at(-1) ?? cellOf(p1(w).pos), `${seed}: ${at}`).toEqual(at);
			}
			expect(give(w, { t: 'startQuest' })).toEqual({ ok: false, reason: 'questing' });
		}
	});

	it('is won with 💦 alone in a few minutes, and the friends and the stars stay', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		const seen: GameEvent[] = [];
		const found = until(
			w,
			() => (seen.push(...drainEvents(w)), w.quest!.step === 'king'),
			presses(w)
		);
		const king = until(
			w,
			() => (seen.push(...drainEvents(w)), w.quest!.step === 'party'),
			presses(w)
		);
		expect(found / 20).toBeGreaterThan(20);
		expect((found + king) / 20).toBeLessThan(240);
		until(w, () => w.quest === null);
		seen.push(...drainEvents(w));
		const lines = seen.flatMap((e) =>
			e.t === 'robotSays' && e.line.includes('jam') ? [e.line] : []
		);
		expect(lines).toEqual(['tilk.jamStart', 'tilk.jamFirst', 'tilk.jamKing', 'tilk.jamWon']);
		expect(seen.filter((e) => e.t === 'cleaned')).toHaveLength(5);
		expect(seen.at(-1)).toEqual({ t: 'questOver', won: true });
		expect(w.album.friends).toHaveLength(5);
		expect(w.album.friends).toContain('bear');
		expect(w.album.stars).toBeGreaterThanOrEqual(5);
		expect(w.album.rounds).toBe(1);

		// They live near the robots' home, also after a reload.
		const again = load(JSON.parse(JSON.stringify(toSave(w, ''))));
		again.living = true;
		for (let i = 0; i < 21; i++) (tick(w), tick(again));
		for (const world of [w, again])
			expect(world.animals.filter((a) => a.id.startsWith('friend-'))).toHaveLength(5);

		// The next time come the ones that are not friends yet, and more of them.
		give(w, { t: 'startQuest' });
		const kinds = w.quest!.animals.map((a) => a.kind);
		expect(kinds).toHaveLength(5);
		for (const k of ['cat', 'pig', 'bunny', 'fox', 'hedgehog', 'penguin'] as const)
			if (!w.album.friends.includes(k)) expect(kinds).toContain(k);
		expect(w.animals.some((a) => kinds.includes(a.kind))).toBe(false); // nobody is in two places
	});

	it('goes faster together, and has one more animal then', () => {
		const time = (players: number) => {
			const w = island();
			if (players > 1) second(w);
			give(w, { t: 'startQuest' });
			expect(w.quest!.animals).toHaveLength(3 + players);
			const all = [...w.players.keys()].map((id) => presses(w, id));
			return until(
				w,
				() => w.quest!.step === 'king',
				() => all.forEach((go) => go())
			);
		};
		expect(time(2)).toBeLessThan(time(1));
	});

	it('sends each of four to another animal with 💦', () => {
		for (const seed of [1, 7, 2026]) {
			const w = island(seed);
			const [x, y, z] = p1(w).pos;
			for (const id of ['p2', 'p3', 'p4']) w.players.set(id, newPlayer([x, y, z]));
			give(w, { t: 'startQuest' });
			expect(w.quest!.animals).toHaveLength(6); // all there are
			const all = [...w.players.keys()];
			for (const id of all) give(w, { t: 'wash' }, id);
			expect(new Set(all.map((id) => playerOf(w, id).wash!.id)).size).toBe(4);
		}
	});

	it('a clean animal runs after the one who washed it', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		until(w, () => w.quest!.animals.some((a) => a.by), presses(w));
		const friend = w.quest!.animals.find((a) => a.by)!;
		give(w, { t: 'walkTo', at: [32, 3, 32] });
		until(w, () => !p1(w).path.length);
		for (let i = 0; i < 200; i++) tick(w);
		const [x, , z] = p1(w).pos;
		expect(Math.hypot(friend.pos[0] - x, friend.pos[2] - z)).toBeLessThan(3);
	});

	it('water reaches an animal that has been walled in', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		const [a] = w.quest!.animals;
		w.quest!.animals = [a];
		const [x, , z] = cellOf(a.pos);
		for (let dx = -7; dx <= 7; dx++)
			for (let dz = -7; dz <= 7; dz++)
				if (
					Math.max(Math.abs(dx), Math.abs(dz)) === 7 &&
					x + dx > 0 &&
					x + dx < 63 &&
					z + dz > 0 &&
					z + dz < 63
				)
					for (let up = 0; up < 3; up++) {
						const at: Vec3 = [x + dx, groundAt(w, x + dx, z + dz), z + dz];
						give(w, { t: 'placeBlock', at, block: 1 });
					}
		until(w, () => a.jam === 0, presses(w), 3000);
		expect(a.by).toBe('p1');
	});

	it('who holds the keys squirts while walking past', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		const [a] = w.quest!.animals;
		p1(w).pos = [a.pos[0] - 4, a.pos[1], a.pos[2]];
		tick(w);
		give(w, { t: 'wash', id: a.id });
		const was = a.jam;
		for (let i = 0; i < 12; i++) {
			give(w, { t: 'steer', x: 0, z: 0.5, jump: false });
			tick(w);
		}
		expect(p1(w).pos[2]).toBeGreaterThan(a.home[2] + 0.5);
		expect(a.jam).toBeLessThan(was);
		give(w, { t: 'walkTo', at: [32, 3, 32] }); // a tap elsewhere stops the water
		expect(p1(w).wash).toBeNull();
	});

	it('says why something cannot be washed', () => {
		const w = island();
		expect(give(w, { t: 'wash' })).toEqual({ ok: false, reason: 'noQuest' });
		expect(give(w, { t: 'leaveQuest' })).toEqual({ ok: false, reason: 'noQuest' });
		give(w, { t: 'startQuest' });
		expect(give(w, { t: 'wash', id: 'king' })).toEqual({ ok: false, reason: 'clean' });
		expect(give(w, { t: 'wash', id: 'p1' })).toEqual({ ok: false, reason: 'clean' });
		p1(w).jam = 10;
		expect(give(w, { t: 'wash' })).toEqual({ ok: false, reason: 'jammed' });
		const fresh = island();
		beginIntro(fresh);
		expect(give(fresh, { t: 'startQuest' })).toEqual({ ok: false, reason: 'notYet' });
	});
});

describe('the Jam King', () => {
	it('shows where he will land, and covers in jam only who stays there', () => {
		const w = island();
		const king = toKing(w);
		const p2 = second(w);
		until(w, () => king.hop === null);
		king.hop = null;
		king.pos = place(w, 32, 26);
		king.rest = 1;
		p1(w).jam = p2.jam = 0;
		p1(w).pos = p2.pos = place(w, 32, 30);
		tick(w);
		const { to } = king.hop!;
		expect(Math.hypot(to[0] - 32.5, to[2] - 30.5)).toBeLessThan(SPLAT); // he comes for them
		expect((CROUCH + HOP) / 20).toBeGreaterThanOrEqual(2); // seconds: time to run
		p2.pos = [to[0] + 1, to[1], to[2]];
		give(w, { t: 'walkTo', at: [32, 3, 38] });
		drainEvents(w);
		until(w, () => king.hop === null);
		expect(p1(w).jam).toBe(0);
		expect(p2.jam).toBeGreaterThan(STUCK - 3);
		expect(drainEvents(w)).toContainEqual({ t: 'jammed', by: 'p2' });
	});

	it('jam makes slow, goes off by itself, and faster when a friend washes it', () => {
		const w = island();
		toKing(w);
		w.quest!.king!.rest = 10_000;
		w.quest!.king!.hop = null;
		const p2 = second(w);
		const far = (ticks: number) => {
			p2.pos = place(w, 28, 32);
			for (let i = 0; i < ticks; i++)
				(give(w, { t: 'steer', x: 1, z: 0, jump: false }, 'p2'), tick(w));
			give(w, { t: 'steer', x: 0, z: 0, jump: false }, 'p2');
			return p2.pos[0] - 28.5;
		};
		const quick = far(20);
		p2.jam = STUCK;
		expect(far(20)).toBeLessThan(quick / 2);
		expect(until(w, () => p2.jam === 0)).toBeGreaterThan(STUCK / 2);
		p2.jam = STUCK;
		p1(w).pos = place(w, 29, 34);
		expect(give(w, { t: 'wash', id: 'p2' }).ok).toBe(true);
		expect(until(w, () => p2.jam === 0)).toBeLessThan(STUCK / 3);
		expect(p1(w).wash).toBeNull();
	});

	it('only who began it may stop it, unless they have gone', () => {
		const w = island();
		second(w);
		give(w, { t: 'startQuest' });
		expect(give(w, { t: 'leaveQuest' }, 'p2')).toEqual({ ok: false, reason: 'notYours' });
		p1(w).away = true;
		expect(give(w, { t: 'leaveQuest' }, 'p2').ok).toBe(true);
		expect(w.quest).toBeNull();
		expect(w.album.friends).toEqual([]); // still in jam: they come again the next time
	});
});

describe('stars and hats', () => {
	it('a star counts for everybody, once, and enough of them open a hat', () => {
		const w = island();
		const p2 = second(w);
		give(w, { t: 'startQuest' });
		expect(give(w, { t: 'wear', hat: 1 }, 'p2')).toEqual({ ok: false, reason: 'locked' });
		for (const { at } of w.quest!.stars.slice(0, HATS[1].stars)) {
			p2.pos = [at[0] + 0.5, at[1], at[2] + 0.5];
			tick(w);
			tick(w);
		}
		expect(w.album.stars).toBe(HATS[1].stars);
		expect(give(w, { t: 'wear', hat: 1 }, 'p2').ok).toBe(true);
		expect(give(w, { t: 'wear', hat: 2 })).toEqual({ ok: false, reason: 'locked' });
		expect(give(w, { t: 'wear', hat: 99 })).toEqual({ ok: false, reason: 'locked' });
		expect([p1(w).hat, p2.hat]).toEqual([0, 1]);
		expect(load(toSave(w, '')).players.get('p2')!.hat).toBe(1);
	});

	it('the first adventure always opens one, and all the hats are open after a few', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		expect(HATS[1].stars).toBeLessThanOrEqual(5); // the king's own stars
		expect(HATS.at(-1)!.stars / (w.quest!.stars.length + 5)).toBeLessThan(6);
	});
});

describe('on a shared island and beside the rest of the game', () => {
	it('two computers with the same commands have the same adventure, also one that comes in the middle', () => {
		const [a, b] = [island(), island()];
		const c = emptyWorld(0);
		for (const w of [a, b]) second(w);
		for (let i = 0; i < 2500; i++) {
			if (i === 700) become(c, readWhole(toWhole(a)));
			for (const w of i < 700 ? [a, b] : [a, b, c]) {
				if (i === 5) give(w, { t: 'startQuest' }, 'p2');
				if (i > 5 && w.quest) (presses(w)(), presses(w, 'p2')());
				tick(w);
			}
			if (i % 500 === 499) expect(hashWhole(b)).toBe(hashWhole(a));
		}
		expect(a.album.friends.length).toBeGreaterThan(1);
		expect(hashWhole(c)).toBe(hashWhole(a));
	});

	it('waits during a race, and the end of a session ends it', () => {
		const w = island();
		give(w, { t: 'startQuest' });
		for (let i = 0; i < 40; i++) tick(w);
		const before = JSON.stringify(w.quest);
		give(w, { t: 'startRace', kind: 'tower', level: 0 });
		expect(give(w, { t: 'wash' })).toEqual({ ok: false, reason: 'racing' });
		for (let i = 0; i < 100; i++) tick(w);
		give(w, { t: 'leaveRace' });
		expect(JSON.stringify(w.quest)).toBe(before);
		give(w, { t: 'bedtime' });
		expect(w.quest).toBeNull();
	});
});
