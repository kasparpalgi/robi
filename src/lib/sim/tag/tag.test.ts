import { describe, expect, it } from 'vitest';
import { learn, tagPace } from '../challenge.ts';
import { apply, type Command } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { grass } from '../match/field.ts';
import { beginIntro } from '../onboarding.ts';
import { newPlayer, playerOf } from '../players.ts';
import { hashWorld } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { become, hashWhole, readWhole, toWhole } from '../whole.ts';
import { drainEvents, emptyWorld, isSolid, blockAt, type GameEvent, type World } from '../world.ts';
import { apart, bodyOf } from './run.ts';
import { inJam } from './tag.ts';

const PACE = 2.2;
const START = { t: 'startTag', pace: PACE } as const;
const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	return w;
};
const give = (w: World, cmd: Command, by = 'p1') => apply(w, cmd, undefined, by);
const run = (w: World, ticks: number) => {
	for (let i = 0; i < ticks; i++) tick(w);
};
function until(w: World, done: () => boolean, each = () => {}, most = 3000) {
	for (let i = 0; i < most; i++) {
		if (done()) return i;
		each();
		tick(w);
	}
	throw new Error(`not after ${most} ticks`);
}
const over = (w: World) => () => w.tag?.step === 'over';
const playing = (w: World) => () => w.tag?.step === 'play';
const jammed = (w: World) => w.tag!.mates.filter((m) => m.jam).map((m) => m.id);
/** A child who only taps: in jam on 🫐, and clean on the grass, at the corner that is furthest from all in jam. */
function taps(w: World, by = 'p1', slow = 20) {
	let idle = 0;
	return () => {
		const { tag } = w;
		const me = tag?.mates.find((m) => m.id === by);
		if (!me || tag!.step !== 'play' || me.after || playerOf(w, by).path.length) return;
		if (++idle < slow) return;
		idle = 0;
		if (me.jam) return void give(w, { t: 'chase' }, by);
		const { min, max } = grass(tag!.at);
		const corners = [min[0] + 1, max[0] - 2].flatMap((x) =>
			[min[2] + 1, max[2] - 2].map((z): [number, number, number] => [x, min[1], z])
		);
		const far = (at: number[]) => Math.min(...jammed(w).map((id) => apart(bodyOf(w, id)!.pos, at)));
		give(w, { t: 'walkTo', at: corners.sort((a, b) => far(b) - far(a))[0] }, by);
	};
}

describe('tag with jam', () => {
	it('a child who only taps catches the robots, and the last clean one begins the next round', () => {
		for (let seed = 1; seed <= 8; seed++) {
			const w = island(seed);
			give(w, START);
			expect(jammed(w)).toEqual(['p1']);
			until(w, over(w), taps(w));
			expect(jammed(w)).toHaveLength(3);
			const { next } = w.tag!;
			expect(jammed(w)).not.toContain(next);
			expect(drainEvents(w).filter((e) => e.t === 'tagWon')).toEqual([
				{ t: 'tagWon', won: [next, 'p1'] }
			]);
			expect(give(w, START).ok).toBe(true); // 🔁
			expect(jammed(w)).toEqual([next]);
			expect(w.tag!.step).toBe('count');
		}
	});

	it('a clean child who runs away wins mostly, and one who stands still does not', () => {
		const rounds = (pace: number, slow: number) =>
			[1, 2, 3, 4, 5, 6].filter((seed) => {
				const w = island(seed);
				give(w, START);
				w.tag!.step = 'over';
				w.tag!.next = 'kopp';
				give(w, { t: 'startTag', pace });
				until(w, over(w), taps(w, 'p1', slow));
				return !inJam(w, 'p1');
			}).length;
		const [easy, hard, still] = [rounds(PACE, 20), rounds(3.5, 60), rounds(PACE, 9999)];
		expect(easy).toBeGreaterThan(3);
		expect(hard).toBeLessThan(easy);
		expect(still).toBeLessThan(3);
	}, 20_000);

	it('is over in less than two minutes, also when nobody does anything', () => {
		const w = island();
		give(w, START);
		const ticks = until(w, () => w.tag === null);
		expect(ticks / 20).toBeLessThan(120);
		const won = drainEvents(w).find((e) => e.t === 'tagWon');
		expect(won).toEqual({ t: 'tagWon', won: ['kopp', 'tilk', 'piilu'] }); // nobody was caught
	});

	it('who is caught giggles first, and then chases too', () => {
		const w = island();
		give(w, START);
		until(w, playing(w));
		const kopp = w.robots[0];
		p1(w).pos = [kopp.pos[0] + 0.5, kopp.pos[1], kopp.pos[2]];
		drainEvents(w);
		tick(w);
		const caught = drainEvents(w).filter((e) => e.t === 'caught');
		expect(caught).toMatchObject([{ id: 'kopp', by: 'p1' }]);
		const [x, y, z] = kopp.pos;
		let high = 0;
		for (let i = 0; i < 30; i++) {
			tick(w);
			high = Math.max(high, kopp.pos[1] - y);
			expect([kopp.pos[0], kopp.pos[2]]).toEqual([x, z]);
		}
		expect(high).toBeGreaterThan(0.3);
		until(w, () => kopp.pos[0] !== x);
		expect(kopp.pos[1]).toBe(y);
	});

	it('a tap on somebody chases them, and a tap on the grass or the keys stop that', () => {
		const w = island();
		expect(give(w, { t: 'chase' })).toEqual({ ok: false, reason: 'notPlaying' });
		give(w, START);
		until(w, playing(w));
		const me = w.tag!.mates[0];
		give(w, { t: 'chase', id: 'piilu' });
		expect(me.after).toBe('piilu');
		run(w, 3);
		expect(p1(w).path.length).toBeGreaterThan(0);
		give(w, { t: 'walkTo', at: grass(w.tag!.at).min });
		expect(me.after).toBeNull();
		give(w, { t: 'chase', id: 'nobody' });
		expect(me.after).not.toBeNull(); // the nearest
		give(w, { t: 'steer', x: 1, z: 0, jump: false });
		run(w, 1);
		expect(me.after).toBeNull();
		me.jam = false;
		expect(give(w, { t: 'chase' })).toEqual({ ok: false, reason: 'notPlaying' });
	});

	it('nobody leaves the garden or stands in a hedge', () => {
		const w = island(7);
		give(w, START);
		const { min, max } = grass(w.tag!.at);
		until(w, over(w), () => {
			taps(w)();
			for (const { id } of w.tag!.mates) {
				const [x, y, z] = bodyOf(w, id)!.pos;
				expect(x > min[0] && x < max[0] && z > min[2] && z < max[2]).toBe(true);
				expect(isSolid(blockAt(w, Math.floor(x), Math.floor(y + 0.1), Math.floor(z)))).toBe(false);
			}
		});
	});

	it('leaves the island exactly as it was, and says the end once', () => {
		for (const seed of [1, 2026]) {
			const w = island(seed);
			run(w, 300);
			const [x, y, z] = p1(w).pos.map(Math.floor);
			for (let i = 0; i < 3; i++) give(w, { t: 'placeBlock', at: [x + 2, y + i, z], block: 3 });
			const [was, time] = [hashWorld(w), w.time];
			drainEvents(w);
			give(w, START);
			expect(hashWorld(w)).toBe(was); // a save in the middle has the island, too
			const seen: GameEvent[] = [];
			until(w, over(w), taps(w));
			expect(hashWorld(w)).toBe(was);
			until(
				w,
				() => w.tag === null,
				() => seen.push(...drainEvents(w))
			);
			seen.push(...drainEvents(w));
			expect([hashWorld(w), w.time]).toEqual([was, time]);
			expect(seen.flatMap((e) => (e.t === 'raceCount' ? [e.left] : []))).toEqual([3, 2, 1, 0]);
			expect(seen.at(-1)).toEqual({ t: 'tagOver' });
			expect(give(w, { t: 'undo' }).ok).toBe(true);
		}
	});

	it('refuses what would change the island, and bedtime ends it', () => {
		const w = island();
		expect(give(w, { t: 'leaveTag' })).toEqual({ ok: false, reason: 'notPlaying' });
		give(w, START);
		for (const cmd of [
			START,
			{ t: 'undo' },
			{ t: 'placeBlock', at: [5, 9, 5], block: 1 },
			{ t: 'startMatch' },
			{ t: 'startQuest' },
			{ t: 'startRace', kind: 'tower', level: 0 }
		] satisfies Command[])
			expect(give(w, cmd), cmd.t).toEqual({ ok: false, reason: 'playing' });
		give(w, { t: 'bedtime' });
		expect(w.tag).toBeNull();
		give(w, { t: 'startMatch' });
		expect(give(w, START)).toEqual({ ok: false, reason: 'playing' });
		const fresh = island();
		beginIntro(fresh);
		expect(give(fresh, START)).toEqual({ ok: false, reason: 'notYet' });
	});
});

describe('together', () => {
	it('somebody may come, go and come back, and there is always one in jam', () => {
		const w = island();
		give(w, START);
		until(w, playing(w));
		give(w, { t: 'join', look: 1, color: 2 }, 'p2');
		run(w, 2);
		expect(w.tag!.mates.at(-1)).toMatchObject({ id: 'p2', jam: false });
		give(w, { t: 'away', away: true });
		run(w, 1);
		expect(jammed(w)).toEqual(['kopp']); // the child was the only one
		give(w, { t: 'away', away: false });
		run(w, 1);
		expect(w.tag!.mates.map((m) => m.id)).toContain('p1');
		expect(give(w, { t: 'leaveTag' }, 'p2')).toEqual({ ok: false, reason: 'notYours' });
		give(w, { t: 'part' }, 'p2');
		run(w, 2);
		expect(give(w, { t: 'leaveTag' }).ok).toBe(true);
		expect([...w.players.keys()]).toEqual(['p1']);
	});

	it('two pages agree on who is caught, also one that comes in the middle', () => {
		const a = island();
		a.players.set('p2', newPlayer([...p1(a).pos]));
		const b = island();
		become(b, readWhole(toWhole(a)));
		let c: World | null = null;
		const all = () => [a, b, ...(c ? [c] : [])];
		for (const w of all()) give(w, START, 'p2');
		let n = 0;
		until(
			a,
			() => a.tag === null,
			() => {
				if (++n === 160) become((c = emptyWorld(1)), readWhole(toWhole(a)));
				if (n % 20 === 0)
					for (const w of all().slice(1)) {
						expect(jammed(w)).toEqual(jammed(a));
						expect(hashWhole(w)).toBe(hashWhole(a));
					}
				// What each child taps goes to every page, as the server does it.
				for (const [by, every] of [
					['p1', 23],
					['p2', 31]
				] as const)
					// prettier-ignore
					if (n % every === 0)
						for (const w of all()) {
							give(w, { t: 'chase' }, by);
							if (!inJam(w, by)) give(w, { t: 'walkTo', at: grass(w.tag!.at).min }, by);
						}
				for (const w of all().slice(1)) tick(w);
			}
		);
		expect(c).not.toBeNull();
		for (const w of all().slice(1)) expect(hashWhole(w)).toBe(hashWhole(a));
	});
});

it('the robots get slower after two losses in a row, and faster after a win', () => {
	const w = island();
	const paces = [false, false, false, true].map((won) => {
		learn(w.challenge, 'tag', 0, won);
		return tagPace(w, 0);
	});
	expect(paces[0]).toBe(PACE);
	expect(paces[1]).toBeLessThan(PACE);
	expect(paces[2]).toBeLessThan(paces[1]);
	expect(paces[3]).toBeCloseTo(paces[1]);
	for (const level of [0, 1, 2]) expect(tagPace(island(), level)).toBeLessThan(4); // the child
});
