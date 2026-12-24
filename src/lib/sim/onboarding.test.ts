import { describe, expect, it } from 'vitest';
import { apply } from './commands.ts';
import { SOWN, RIPE, stageOf } from './farm.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { beginIntro, countBlocks, introScreen, tickIntro } from './onboarding.ts';
import { cellOf } from './path.ts';
import { load, toSave } from './serialize.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { buildingBlock, drainEvents, type World } from './world.ts';
import { p1 } from './testing.ts';

const island = () => {
	const w = createWorld(2026);
	wake(w);
	beginIntro(w);
	drainEvents(w);
	return w;
};
const kopp = (w: World) => w.robots[0];
const said = (w: World) => drainEvents(w).flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));

/** Ticks until the intro is at a step (or gives up), and returns what was said on the way. */
function until(w: World, stepId: string | null, ticks = 6000) {
	const lines: string[] = [];
	for (let i = 0; i < ticks && (w.intro?.step ?? null) !== stepId; i++) {
		step(w, TICK_SECONDS);
		lines.push(...said(w));
	}
	expect(w.intro?.step ?? null).toBe(stepId);
	return lines;
}

/** The child puts a block down beside the avatar. */
function placeBlock(w: World, color: number, dx: number) {
	const [x, y, z] = cellOf(p1(w).pos);
	expect(
		apply(w, { t: 'placeBlock', at: [x + dx, y, z + 2], block: buildingBlock(color, 0) }).ok
	).toBe(true);
}

describe('the first five minutes', () => {
	it('starts with the avatar, which the child chooses', () => {
		const w = island();
		const time = w.time;
		step(w, 1);
		expect(w.intro?.step).toBe('avatar'); // waits for the picker
		expect(apply(w, { t: 'chooseAvatar', look: 9, color: 0 }).ok).toBe(false);
		expect(apply(w, { t: 'chooseAvatar', look: 3, color: 6 }).ok).toBe(true);
		expect(p1(w).avatar).toEqual({ look: 3, color: 6 });
		expect(w.intro?.step).toBe('hello');
		expect(w.time).toBe(time); // the sun waits for the intro
	});

	it('plays every step with the child, one control at a time', () => {
		const w = island();
		apply(w, { t: 'chooseAvatar', look: 0, color: 0 });
		step(w, TICK_SECONDS);
		expect(said(w)).toEqual(['kopp.hello']);
		const [px, , pz] = p1(w).pos;
		expect([kopp(w).pos[0] - px, kopp(w).pos[2] - pz]).toEqual([0, -6]); // where the avatar looks
		until(w, 'walk');
		expect(introScreen('walk').unlocked).toEqual([]);

		apply(w, { t: 'walkTo', at: cellOf(kopp(w).pos) });
		expect(until(w, 'choose')).toContain('kopp.arrived');
		expect(introScreen('choose').cards).toEqual(['house', 'tower', 'slideTower']);

		const [x, y, z] = cellOf(p1(w).pos);
		const order = { blueprint: 'tower', params: {}, at: [x + 3, y, z + 3] };
		expect(
			apply(w, { t: 'assignTask', robot: 'kopp', task: { cap: 'build', args: order } }).ok
		).toBe(true);
		expect(until(w, 'watch')).toContain('kopp.goodChoice');
		expect(until(w, 'blocks')).toContain('kopp.done1');
		expect(introScreen('blocks').unlocked).toEqual(['build']);

		const built = countBlocks(w);
		for (let i = 0; i < 3; i++) placeBlock(w, 0, i - 4);
		until(w, 'color');
		placeBlock(w, 5, -5);
		expect(countBlocks(w)).toBe(built + 4);

		const tilk = until(w, 'tilk');
		expect(tilk).toEqual(['tilk.hello', 'tilk.thirsty', 'tilk.tapBed']);
		const bed = w.intro!.target!;
		expect(stageOf(w.objects.get(bed)!)).toBe(SOWN);
		apply(w, { t: 'tapObject', id: bed });
		expect(until(w, 'piilu')).toContain('tilk.growing');
		expect(stageOf(w.objects.get(bed)!)).toBe(RIPE); // the carrots pop up

		expect(said(w)).toEqual([]); // said already, on the way to this step
		const chest = w.objects.get('chest-trampoline')!;
		apply(w, { t: 'walkTo', at: [chest.at[0] + 1, chest.at[1], chest.at[2]] });
		for (let i = 0; i < 3000 && !apply(w, { t: 'tapObject', id: chest.id }).ok; i++)
			step(w, TICK_SECONDS);
		expect(until(w, 'order')).toContain('piilu.trampoline');
		expect(introScreen('order').unlocked).toEqual([
			'build',
			'look',
			'catalog',
			'robots',
			'undo',
			'stop'
		]);

		apply(w, {
			t: 'assignTask',
			robot: 'tilk',
			task: { cap: 'move', args: { to: cellOf(p1(w).pos) } }
		});
		until(w, null);
	});

	it('moves on when the child does nothing: Kopp comes over after 20 seconds', () => {
		const w = island();
		apply(w, { t: 'chooseAvatar', look: 0, color: 0 });
		expect(until(w, 'walk')).toContain('kopp.comeToMe');
		for (let i = 0; i < 19.5 * 20; i++) step(w, TICK_SECONDS);
		expect(said(w)).toEqual([]); // nothing for 20 seconds
		const lines = until(w, 'choose', 600);
		expect(lines.slice(0, 2)).toEqual(['kopp.iCome', 'kopp.arrived']);
	});

	it('carries on at the same step after a reload, and skips what an older world lacks', () => {
		const w = island();
		apply(w, { t: 'chooseAvatar', look: 0, color: 0 });
		until(w, 'walk');
		const again = load(JSON.parse(JSON.stringify(toSave(w, ''))));
		expect(again.intro).toMatchObject({ step: 'walk', entered: false });
		w.intro = { step: 'tilk', base: 0, wait: 0, entered: false };
		for (const o of w.objects.values()) if (o.defId === 'carrots') w.objects.delete(o.id);
		w.treasures.forEach((t) => (t.found = true));
		tickIntro(w);
		expect(w.intro.step).toBe('order'); // past Tilk's bed and Piilu's chest
		w.intro.step = 'gone';
		tickIntro(w);
		expect(w.intro).toBeNull();
	});
});
