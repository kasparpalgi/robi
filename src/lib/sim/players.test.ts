import { beforeEach, describe, expect, it } from 'vitest';
import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { apply } from './commands.ts';
import { cellOf } from './path.ts';
import { nearestPlayer, newPlayer, playerOf } from './players.ts';
import { taskFor } from './robots/menu.ts';
import { findPlanSite, findSite, planAt } from './robots/site.ts';
import { hashWorld, load, toSave } from './serialize.ts';
import { flatSpot } from './spots.ts';
import { p1, flatWorld } from './testing.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { beginIntro } from './onboarding.ts';
import { setObject, type World } from './world.ts';

// Two players in one world. p1 stands at [32, 1, 32], and p2 ten blocks to the east.

let w: World;
const p2 = () => playerOf(w, 'p2');
const by2 = (cmd: Parameters<typeof apply>[1]) => apply(w, cmd, undefined, 'p2');
const run = (ticks: number) => {
	for (let i = 0; i < ticks; i++) step(w, TICK_SECONDS);
};

beforeEach(() => {
	w = flatWorld();
	w.players.set('p2', newPlayer([42.5, 1, 32.5]));
	run(2);
});

describe('two players', () => {
	it('walk each on their own, by a tap and by the keys', () => {
		apply(w, { t: 'walkTo', at: [32, 1, 36] });
		by2({ t: 'steer', x: 1, z: 0, jump: false });
		run(20);
		expect(p1(w).pos[0]).toBeCloseTo(32.5, 6);
		expect(p1(w).pos[2]).toBeCloseTo(36.5, 6);
		expect(p2().pos[0]).toBeCloseTo(46.5, 6);
		expect(p2().pos[2]).toBeCloseTo(32.5, 6);
		expect(p1(w).steer.x).toBe(0);
	});

	it('ride each on their own, and only who is near enough', () => {
		const slide: ObjectInstance = {
			id: 's',
			defId: 'slide',
			at: [42, 1, 34],
			rot: 0,
			size: 'M',
			colors: []
		};
		setObject(w, 's', slide);
		expect(apply(w, { t: 'tapObject', id: 's' })).toEqual({ ok: false, reason: 'tooFar' });
		expect(by2({ t: 'tapObject', id: 's' }).ok).toBe(true);
		expect(p2().ride?.kind).toBe('slide');
		expect(p1(w).ride).toBeNull();
		run(5);
		expect(cellOf(p1(w).pos)).toEqual([32, 1, 32]);
	});

	it('each keep their own cell free of what robots build and plant, and of what lands', () => {
		for (const pos of [p1(w).pos, p2().pos]) {
			const here = cellOf(pos);
			expect(flatSpot(w, 1, 1, here)).not.toEqual(here);
			const outside = ({ min, max }: { min: Vec3; max: Vec3 }) =>
				!here.every((v, i) => v >= min[i] && v < max[i]);
			const cell = findSite(w, 'tower', here)!;
			expect(outside(planAt(w, 'tower', cell)!.plan.box)).toBe(true);
			const wish = { parts: [{ template: 'tower', at: [0, 0, 0] as Vec3 }] };
			expect(outside(findPlanSite(w, wish, here)!.plan.box)).toBe(true);
		}
	});

	it('are each found by a robot: the one who calls it, or else the nearest', () => {
		const come = { robot: 'kopp', job: 'come', thing: null } as const;
		const to = (id: string) =>
			(taskFor(w, come, [0, 1, 0], id) as { args: { to: Vec3 } }).args.to[0];
		expect(Math.abs(to('p1') - 32)).toBeLessThanOrEqual(1);
		expect(Math.abs(to('p2') - 42)).toBeLessThanOrEqual(1);
		expect(nearestPlayer(w, [40, 1, 30])).toBe(p2());
		expect(nearestPlayer(w, [30, 1, 30])).toBe(p1(w));
	});

	it('are both saved, with a look of their own', () => {
		apply(w, { t: 'chooseAvatar', look: 1, color: 2 });
		by2({ t: 'chooseAvatar', look: 3, color: 4 });
		const again = load(JSON.parse(JSON.stringify(toSave(w, ''))));
		expect([...again.players.keys()]).toEqual(['p1', 'p2']);
		expect(playerOf(again, 'p2').avatar).toEqual({ look: 3, color: 4 });
		expect(playerOf(again, 'p2').pos).toEqual(p2().pos);
		expect(hashWorld(again)).toBe(hashWorld(w));
	});

	it('only the runner moves in a race, and both are back where they were after it', () => {
		const before = JSON.stringify(toSave(w, '').players);
		expect(by2({ t: 'startRace', kind: 'tower', level: 0 }).ok).toBe(true);
		const start = [...p2().pos];
		run(70); // the countdown
		by2({ t: 'steer', x: 0, z: 1, jump: false });
		run(5);
		expect(p2().pos[2]).toBeGreaterThan(start[2]);
		for (const cmd of [
			{ t: 'steer', x: 1, z: 0, jump: false },
			{ t: 'leaveRace' },
			{ t: 'startRace', kind: 'chest', level: 0 }
		] as const)
			expect(apply(w, cmd)).toEqual({ ok: false, reason: 'racing' });
		expect(cellOf(p1(w).pos)).toEqual([32, 1, 32]);
		expect(JSON.stringify(toSave(w, '').players)).toBe(before);
		expect(by2({ t: 'leaveRace' }).ok).toBe(true);
		expect(JSON.stringify(toSave(w, '').players)).toBe(before);
	});

	it('the first five minutes go on only with the child whose island it is', () => {
		beginIntro(w);
		by2({ t: 'chooseAvatar', look: 1, color: 1 });
		expect(w.intro?.step).toBe('avatar');
		apply(w, { t: 'chooseAvatar', look: 2, color: 2 });
		expect(w.intro?.step).toBe('hello');
	});

	it('nobody else can give a command', () => {
		expect(apply(w, { t: 'walkTo', at: [30, 1, 30] }, undefined, 'p9')).toEqual({
			ok: false,
			reason: 'unknownPlayer'
		});
	});
});
