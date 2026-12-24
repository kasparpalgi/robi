import { describe, expect, it } from 'vitest';
import { bank } from '#lib/i18n/bank.ts';
import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import { RIPE, SOWN, WATERED, stageOf } from '../farm.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { beginIntro } from '../onboarding.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { TICKS_PER_HOUR, drainEvents, setObject, type World } from '../world.ts';
import { cardsOf, type Card, type Condition } from './row.ts';
import { ROBOT_IDS } from './walk.ts';

const NEAR: Vec3 = [32, 1, 26];
const card = (job: Card['job'], thing: string | null = null, when: Condition | null = null) => ({
	job,
	thing,
	when
});
const plant = card('plant', 'carrot');
const water = card('water');
const harvest = card('harvest');

const start = (w: World, robot: RobotId, cards: Card[]) =>
	apply(w, { t: 'startRow', robot, cards, near: NEAR });
/** Runs until the row is over. What was said, and the cards in the order they lit up. */
function run(w: World, robot: RobotId, cards: Card[]) {
	expect(start(w, robot, cards)).toMatchObject({ ok: true });
	const lit: number[] = [];
	let shrugs = 0;
	const said: string[] = [];
	for (let i = 0; i < 30_000 && w.row; i++) {
		if (lit.at(-1) !== w.row.at) lit.push(w.row.at);
		step(w, TICK_SECONDS);
		for (const e of drainEvents(w)) {
			if (e.t === 'robotSays') said.push(e.line);
			if (e.t === 'shrug') shrugs++;
		}
	}
	expect(w.row).toBeNull();
	for (const line of said) expect(bank[line], line).toBeDefined();
	return { said, lit, shrugs };
}
const beds = (w: World) => [...w.objects.values()].filter((o) => o.defId === 'carrots');
const setBed = (w: World, stage: number) =>
	setObject(w, 'bed', {
		id: 'bed',
		defId: 'carrots',
		at: [30, 1, 26],
		rot: 0,
		size: 'M',
		colors: [],
		state: { stage }
	});
const blocks = (w: World) => w.blocks.filter((b) => b >= 1 && b <= 48).length;

describe('a row of cards', () => {
	it('is done in order, and another order ends in another island', () => {
		const good = flatWorld();
		const { said, lit, shrugs } = run(good, 'tilk', [plant, water, card('come')]);
		expect(lit).toEqual([0, 1, 2]);
		expect(shrugs).toBe(0);
		expect([said[0], said.at(-1)]).toEqual(['tilk.rowStart', 'tilk.rowDone']);
		expect(beds(good).map(stageOf)).toEqual([WATERED]);

		const other = flatWorld();
		run(other, 'tilk', [water, plant, card('come')]);
		expect(beds(other).map(stageOf)).toEqual([SOWN]);
	});

	it('that is silly ends with a kind line: the robot shrugs, goes on, and offers to swap', () => {
		const w = flatWorld();
		const { said, lit, shrugs } = run(w, 'tilk', [harvest, water, plant]);
		expect(lit).toEqual([0, 1, 2]);
		expect(said.filter((l) => l === 'tilk.emptyBed')).toHaveLength(2);
		expect(shrugs).toBe(2);
		expect(said.at(-1)).toBe('tilk.rowSwap');
		expect(said).not.toContain('tilk.failed');
		expect(beds(w).map(stageOf)).toEqual([SOWN]);
	});

	it('keeps a card lit while the robot shrugs about it', () => {
		const w = flatWorld();
		start(w, 'tilk', [harvest, water, plant]);
		const ticks = [0, 0, 0];
		for (let i = 0; i < 30_000 && w.row; i++) (ticks[w.row.at]++, step(w, TICK_SECONDS));
		for (const t of ticks) expect(t).toBeGreaterThan(40); // two seconds
	});

	it('shows the empty bed when there is one', () => {
		const w = flatWorld();
		setBed(w, RIPE);
		start(w, 'tilk', [harvest, harvest, water]);
		let aimed = false;
		for (let i = 0; i < 30_000 && w.row; i++) {
			step(w, TICK_SECONDS);
			aimed ||= drainEvents(w).some((e) => e.t === 'shrug') && w.robots[1].aim?.[0] === 30;
		}
		expect(aimed).toBe(true);
		expect(stageOf(w.objects.get('bed')!)).toBe(0);
	});

	it('builds one thing after another, each with its own ↶', () => {
		const w = flatWorld();
		const tower = card('build', 'tower');
		run(w, 'kopp', [tower, card('come'), tower]);
		const both = blocks(w);
		// Tilk's flowers round the last one share its ↶.
		for (let i = 0; i < 5000 && w.robots.some((r) => r.queue.length); i++) step(w, TICK_SECONDS);
		expect(new Set(w.undo.map((e) => e.group)).size).toBe(2);
		apply(w, { t: 'undo' });
		expect(blocks(w)).toBe(both / 2);
		apply(w, { t: 'undo' });
		expect(blocks(w)).toBe(0);
	});

	it.each(ROBOT_IDS)('never fails, whatever cards %s gets', (robot) => {
		const cards = cardsOf(robot);
		expect(cards.length).toBeGreaterThanOrEqual(3);
		for (let i = 0; i < cards.length; i += 3) {
			const w = createWorld(2026);
			const { said } = run(
				w,
				robot,
				[0, 1, 2].map((k) => cards[(i + k) % cards.length])
			);
			expect(said).not.toContain(`${robot}.failed`);
		}
	});

	it('goes on in a living world, before what the robot does by itself', () => {
		const w = createWorld(2026);
		wake(w);
		for (let i = 0; i < 400; i++) step(w, TICK_SECONDS);
		expect(run(w, 'tilk', [plant, water, card('come')]).lit).toEqual([0, 1, 2]);
	});

	it('stops with ✋, and at bedtime, and the island stays as it is then', () => {
		for (const t of ['stopRobots', 'bedtime'] as const) {
			const w = flatWorld();
			start(w, 'kopp', [card('build', 'tower'), card('build', 'house'), card('come')]);
			for (let i = 0; i < 5000 && blocks(w) < 10; i++) step(w, TICK_SECONDS);
			const half = blocks(w);
			apply(w, { t });
			expect(w.row).toBeNull();
			for (let i = 0; i < 2000; i++) step(w, TICK_SECONDS);
			expect(blocks(w)).toBe(half);
		}
	});

	it('is refused when it is not 3 to 5 cards that the robot has', () => {
		const w = flatWorld();
		const reason = (robot: string, cards: Card[]) => {
			const r = start(w, robot as RobotId, cards);
			return r.ok ? null : r.reason;
		};
		expect(reason('vidin', [plant, water, harvest])).toBe('unknownRobot');
		expect(reason('tilk', [plant, water])).toBe('badArgs');
		expect(reason('tilk', Array(6).fill(plant))).toBe('badArgs');
		expect(reason('kopp', [plant, water, harvest])).toBe('cannot');
		expect(reason('kopp', Array(3).fill(card('help')))).toBe('cannot');
		expect(reason('tilk', Array(3).fill(card('water', null, 'night')))).toBe('badArgs');
		expect(w.row).toBeNull();
		beginIntro(w);
		expect(reason('tilk', [plant, water, harvest])).toBe('notYet');
	});
});

describe('the card "kui … siis …"', () => {
	/** Does the row's first card, with this condition, plant a flower? */
	const does = (w: World, when: Condition) => {
		const { said } = run(w, 'tilk', [card('plant', 'flower', when), card('come'), card('come')]);
		const planted = [...w.objects.values()].some((o) => o.defId === 'flower');
		expect(said.includes('tilk.skip')).toBe(!planted);
		return planted;
	};

	it('night: only when it is dark', () => {
		const w = flatWorld();
		expect(does(w, 'night')).toBe(false);
		w.time = 22 * TICKS_PER_HOUR;
		expect(does(w, 'night')).toBe(true);
	});

	it('thirsty: only when a bed is dry', () => {
		const w = flatWorld();
		setBed(w, WATERED);
		expect(does(w, 'thirsty')).toBe(false);
		setBed(w, SOWN);
		expect(does(w, 'thirsty')).toBe(true);
	});

	it('hen: only when one is near the robot', () => {
		const w = flatWorld();
		const [x, y, z] = w.robots[1].pos;
		const hen = { id: 'h', kind: 'hen' as const, home: NEAR, to: null, rest: 0 };
		w.animals = [{ ...hen, pos: [x + 20, y, z] }];
		expect(does(w, 'hen')).toBe(false);
		const [x2, y2, z2] = w.robots[1].pos;
		w.animals = [{ ...hen, pos: [x2 + 2, y2, z2] }];
		expect(does(w, 'hen')).toBe(true);
	});

	it('looks when its turn comes, not when ▶ is pressed', () => {
		const w = flatWorld();
		run(w, 'tilk', [plant, card('water', null, 'thirsty'), card('come')]);
		expect(beds(w).map(stageOf)).toEqual([WATERED]);
	});
});
