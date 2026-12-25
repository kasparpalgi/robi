import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { defOf } from '../catalog/index.ts';
import { fits } from '../collide.ts';
import { apply, type Command } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { beginIntro } from '../onboarding.ts';
import { cellOf, findPath } from '../path.ts';
import { playerOf } from '../players.ts';
import { hashWorld, toSave } from '../serialize.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { stillHidden } from '../treasure.ts';
import { become, hashWhole, readWhole, toWhole } from '../whole.ts';
import { blockAt, drainEvents, emptyWorld, inBounds, isSolid, type World } from '../world.ts';
import { CHEST, DOORS, GIFT, LANDING, PLACES, SECRETS, SHIP, type Secret } from './isle.ts';
import { atSea } from './voyage.ts';

const START = { t: 'startVoyage' } as const;
const LEAVE = { t: 'leaveVoyage' } as const;
const island = (seed = 2026) => {
	const w = createWorld(seed);
	wake(w);
	for (let i = 0; i < 60; i++) tick(w); // the robots and the animals are about
	drainEvents(w);
	return w;
};
const give = (w: World, cmd: Command, by = 'p1') => apply(w, cmd, undefined, by);
function until(w: World, done: () => boolean, most = 2000) {
	for (let i = 0; i < most; i++) {
		if (done()) return i;
		tick(w);
	}
	throw new Error(`not after ${most} ticks`);
}
const landed = (w: World) => until(w, () => w.voyage?.step === 'here');
const home = (w: World) => until(w, () => w.voyage === null);
/** There, ashore. */
function there(seed?: number) {
	const w = island(seed);
	give(w, START);
	landed(w);
	return w;
}
/** Walks to a secret place with one tap on it. */
function find(w: World, place: Secret, by = 'p1') {
	give(w, { t: 'walkTo', at: SECRETS[place] }, by);
	return until(w, () => w.voyage!.found.includes(place));
}
const events = (w: World, t: string) => drainEvents(w).filter((e) => e.t === t);

describe('the second island', () => {
	it.each([1, 7, 2026])('there and back, and home %i is exactly as it was', (seed) => {
		const w = island(seed);
		const [was, saved] = [hashWorld(w), JSON.stringify(toSave(w, ''))];
		const [blocks, time, nextId] = [w.blocks.slice(), w.time, w.nextId];
		expect(give(w, START).ok).toBe(true);
		expect(w.blocks).not.toEqual(blocks);
		expect(JSON.stringify(toSave(w, ''))).toBe(saved); // a save on the way is home
		landed(w);
		give(w, { t: 'walkTo', at: [28, 3, 47] });
		for (let i = 0; i < 100; i++) tick(w);
		expect(cellOf(p1(w).pos)).toEqual([28, 3, 47]);
		expect(JSON.stringify(toSave(w, ''))).toBe(saved);
		expect(give(w, LEAVE).ok).toBe(true);
		home(w);
		expect(hashWorld(w)).toBe(was);
		expect(w.blocks).toEqual(blocks);
		expect([w.time, w.nextId]).toEqual([time, nextId]);
		expect(JSON.stringify(toSave(w, ''))).toBe(saved);
	});

	it('home stays the same when everything is found: only the album grows', () => {
		const w = there();
		for (const place of PLACES) find(w, place);
		give(w, LEAVE);
		home(w);
		const { album } = w;
		expect(album).toEqual({ friends: ['owl'], stars: album.stars, rounds: 0, things: ['snowman'] });
		expect(album.stars).toBeGreaterThanOrEqual(3);
		w.album = { friends: [], stars: 0, rounds: 0, things: [] };
		expect(hashWorld(w)).toBe(hashWorld(island()));
	});

	it('stands on firm ground: everything fits, and each secret place and star can be walked to and back', () => {
		const w = there();
		for (const obj of w.objects.values()) {
			expect(fits(w, obj), obj.id).toBe(true);
			expect(defOf(obj.defId), obj.id).toBeDefined();
		}
		const goals: Vec3[] = [...PLACES.map((p) => SECRETS[p]), ...w.voyage!.stars.map((s) => s.at)];
		for (const to of goals) {
			expect(findPath(w, LANDING, to).at(-1), String(to)).toEqual(to);
			expect(findPath(w, to, LANDING).at(-1), String(to)).toEqual(LANDING);
		}
		for (const place of PLACES)
			expect(findPath(w, LANDING, DOORS[place]).at(-1)).toEqual(DOORS[place]);
	});

	it('the secret places are hidden: nobody finds one from outside its walls', () => {
		const w = there();
		const me = p1(w);
		for (const place of PLACES) {
			const [x, y, z] = SECRETS[place];
			for (let dx = -4; dx <= 4; dx++)
				for (let dz = -4; dz <= 4; dz++)
					for (let dy = -1; dy <= 9; dy++) {
						const at: Vec3 = [x + dx, y + dy, z + dz];
						if (
							!inBounds(at) ||
							isSolid(blockAt(w, ...at)) ||
							!isSolid(blockAt(w, at[0], at[1] - 1, at[2]))
						)
							continue;
						w.voyage!.found = [];
						me.pos = [at[0] + 0.5, at[1], at[2] + 0.5];
						tick(w);
						const roof = [1, 2, 3, 4, 5].some((up) =>
							isSolid(blockAt(w, at[0], at[1] + up, at[2]))
						);
						if (w.voyage!.found.includes(place)) expect(roof, `${place} ${at}`).toBe(true);
					}
		}
	});

	it('gives a snowman, an owl that comes along, and stars, once, to the island of the child', () => {
		const w = there();
		expect(stillHidden(w)).toContain('snowman');
		const snowman: Command = {
			t: 'placeObject',
			def: 'snowman',
			at: [30, 3, 30],
			rot: 0,
			size: 'M',
			colors: []
		};
		drainEvents(w);

		find(w, 'fall');
		expect(events(w, 'secret')).toMatchObject([{ place: 'fall', by: 'p1' }]);
		expect(w.objects.get(CHEST)?.state?.on).toBe(true);
		expect(w.objects.has(GIFT.id)).toBe(true);
		expect(give(w, snowman)).toEqual({ ok: false, reason: 'playing' }); // no building there

		find(w, 'tree');
		const [owl] = w.voyage!.animals;
		expect(owl.by).toBe('p1');
		give(w, { t: 'walkTo', at: LANDING });
		until(w, () => !p1(w).path.length);
		for (let i = 0; i < 60; i++) tick(w);
		expect(Math.hypot(owl.pos[0] - p1(w).pos[0], owl.pos[2] - p1(w).pos[2])).toBeLessThan(4);

		const stars = w.album.stars;
		find(w, 'bridge');
		expect(w.album.stars).toBeGreaterThanOrEqual(stars + 3);
		expect(w.voyage!.stars.slice(0, 3).every((s) => s.got)).toBe(true);

		give(w, LEAVE);
		home(w);
		expect(stillHidden(w)).not.toContain('snowman');
		expect(
			give(w, { ...snowman, at: cellOf(p1(w).pos).map((v, i) => v + (i ? 0 : 2)) as Vec3 }).ok
		).toBe(true);
		until(w, () => w.animals.some((a) => a.kind === 'owl')); // it lives there now

		// Another time: the same places, but nothing twice.
		give(w, START);
		landed(w);
		for (const place of PLACES) find(w, place);
		expect(w.album.friends).toEqual(['owl']);
		expect(w.album.things).toEqual(['snowman']);
	});

	it('sails in from the sea with everybody on the deck, and nobody can walk off it', () => {
		const w = island();
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		give(w, START, 'p2');
		let far = Infinity;
		while (w.voyage?.step === 'out') {
			const now = atSea(w.voyage)!;
			expect(now).toBeLessThan(far);
			far = now;
			expect(give(w, { t: 'walkTo', at: [32, 3, 50] })).toEqual({ ok: false, reason: 'playing' });
			for (const { pos } of [...w.players.values(), ...w.robots]) {
				expect(pos[1]).toBe(2);
				expect(Math.abs(pos[0] - SHIP.at[0] - 1.5)).toBeLessThan(1.5);
				expect(Math.abs(pos[2] - SHIP.at[2] - 3 - now)).toBeLessThan(3);
			}
			tick(w);
		}
		const feet = [...w.players.values(), ...w.robots].map(({ pos }) => cellOf(pos));
		for (const [x, y, z] of feet) {
			expect(isSolid(blockAt(w, x, y, z))).toBe(false);
			expect(isSolid(blockAt(w, x, y - 1, z))).toBe(true);
		}
		expect(new Set(feet.map(String)).size).toBe(5); // each has a place of its own
		expect(w.objects.has(SHIP.id)).toBe(true);
	});

	it('only the one who began ends it, and bedtime ends it at once', () => {
		const w = island();
		expect(give(w, LEAVE)).toEqual({ ok: false, reason: 'notPlaying' });
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		give(w, START);
		expect(give(w, START, 'p2')).toEqual({ ok: false, reason: 'playing' });
		expect(give(w, LEAVE)).toEqual({ ok: false, reason: 'notPlaying' }); // not before they are there
		landed(w);
		expect(give(w, LEAVE, 'p2')).toEqual({ ok: false, reason: 'notYours' });
		expect(give(w, { t: 'startMatch' })).toEqual({ ok: false, reason: 'playing' });
		give(w, { t: 'bedtime' });
		expect(w.voyage).toBeNull();
	});

	it('waits until the first five minutes are over', () => {
		const w = createWorld(1);
		beginIntro(w);
		expect(give(w, START)).toEqual({ ok: false, reason: 'notYet' });
	});

	it('somebody comes in the middle, somebody goes, and home is as it was', () => {
		const w = island();
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		const blocks = w.blocks.slice();
		give(w, START);
		landed(w);
		give(w, { t: 'join', look: 2, color: 2 }, 'p3');
		tick(w);
		const [x, y, z] = cellOf(playerOf(w, 'p3').pos);
		expect(isSolid(blockAt(w, x, y, z))).toBe(false);
		give(w, { t: 'part' }, 'p2');
		find(w, 'bridge', 'p3');
		give(w, LEAVE);
		home(w);
		expect(w.blocks).toEqual(blocks);
		expect([...w.players.keys()]).toEqual(['p1', 'p3']);
	});

	it('Piilu goes along, and shows the way to one who finds nothing', () => {
		const w = there();
		const piilu = w.robots.find((r) => r.id === 'piilu')!;
		give(w, { t: 'walkTo', at: [28, 3, 47] });
		for (let i = 0; i < 200; i++) tick(w);
		expect(Math.hypot(piilu.pos[0] - p1(w).pos[0], piilu.pos[2] - p1(w).pos[2])).toBeLessThan(4);
		drainEvents(w);
		until(w, () => w.voyage!.guide.to !== null);
		const { to } = w.voyage!.guide;
		// The child follows it, a tap at a time.
		let taps = 0;
		until(w, () => {
			if (++taps % 10 === 0) give(w, { t: 'walkTo', at: cellOf(piilu.pos) });
			return w.voyage!.guide.there;
		});
		expect(events(w, 'robotSays').map((e) => 'line' in e && e.line)).toEqual([
			'piilu.followMe',
			'piilu.sparkles'
		]);
		expect(Math.hypot(piilu.pos[0] - DOORS[to!][0], piilu.pos[2] - DOORS[to!][2])).toBeLessThan(
			2.5
		);
		find(w, to!);
		tick(w);
		expect(w.voyage!.guide.to).toBeNull();
	});

	it('goes whole to another page in the middle, and both go on the same', () => {
		const w = there();
		find(w, 'tree');
		const other = emptyWorld(0);
		become(other, readWhole(JSON.parse(JSON.stringify(toWhole(w)))));
		expect(hashWhole(other)).toBe(hashWhole(w));
		for (const one of [w, other]) {
			give(one, LEAVE);
			home(one);
		}
		expect(hashWhole(other)).toBe(hashWhole(w));
	});
});
