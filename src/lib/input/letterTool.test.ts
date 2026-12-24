import { beforeEach, describe, expect, it } from 'vitest';
import { closePanels, view } from '#lib/game.svelte.ts';
import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { apply } from '#lib/sim/commands.ts';
import { createWorld } from '#lib/sim/island.ts';
import { letterOf } from '#lib/sim/letters.ts';
import { beginIntro } from '#lib/sim/onboarding.ts';
import { flatSpot } from '#lib/sim/spots.ts';
import type { World } from '#lib/sim/world.ts';
import { createLetterTool } from './letterTool.ts';
import { createRowTool } from './rowTool.ts';
import { p1 } from '#lib/sim/testing.ts';

let world: World;
const come = { job: 'come', thing: null, when: null } as const;
const startRow = (w: World) =>
	apply(w, { t: 'startRow', robot: 'kopp', cards: [come, come, come], near: [32, 3, 26] });
const setup = (waits: (() => void)[] | null = null, askWord = () => false) => {
	const said: string[] = [];
	const sent: [string, boolean][] = [];
	const tool = createLetterTool(world, {
		say: (id) => said.push(id),
		saying: async (id) => said.push(id),
		send: (letter, right) => sent.push([letter, right]),
		askWord,
		spot: () => flatSpot(world, 1, 1, p1(world).pos.map(Math.floor) as Vec3),
		screenAt: () => [10, 10],
		landed: () => said.push('landed'),
		wait: () => (waits ? new Promise<void>((done) => waits.push(done)) : Promise.resolve())
	});
	/** So many seconds of the game. Returns when a question came up. */
	const run = (seconds: number) => {
		for (let s = 0; s < seconds; s += 0.5) {
			tool.frame(0.5);
			if (view.letter) return s + 0.5;
		}
		return null;
	};
	const blocks = () => [...world.objects.values()].flatMap((o) => letterOf(o) ?? []);
	return { tool, said, sent, run, blocks };
};

beforeEach(() => {
	world = createWorld(2026);
	closePanels();
	Object.assign(view, { reading: true, learning: {}, speech: null, intro: null, ending: false });
	Object.assign(view, { hearing: false, thinking: null, selected: null });
});

describe('when a letter is asked', () => {
	it('comes after three quiet minutes, and three minutes after the last one was over', () => {
		const { tool, run } = setup();
		expect(run(1000)).toBe(180);
		for (let i = 0; i < 20; i++) tool.frame(0.5); // the child looks at it for 10 seconds
		tool.close();
		expect(run(1000)).toBe(180);
	});

	it('goes away by itself when nobody answers, and nothing is written down', () => {
		const { tool, run, sent } = setup();
		run(200);
		for (let i = 0; i < 62; i++) tool.frame(0.5);
		expect(view.letter).toBeNull();
		expect([view.learning, sent]).toEqual([{}, []]);
	});

	const busy: [string, () => void][] = [
		['the switch is off', () => (view.reading = false)],
		['the server is away', () => (view.learning = null)],
		['the build palette is open', () => (view.menu = true)],
		['the catalogue is open', () => (view.catalog = true)],
		['an order is being given', () => (view.wish = 'kopp' as RobotId)],
		['a block is in hand', () => (view.tool = 'build')],
		['an object is selected', () => (view.selected = 'o1')],
		['a robot talks', () => (view.speech = { who: 'tilk', text: 'Tere!', icons: '👋' })],
		['the child talks', () => (view.hearing = true)],
		['the session is over', () => (view.ending = true)],
		['the robots must not interrupt', () => (world.calm = true)],
		['the intro goes on', () => beginIntro(world)],
		['a row of cards is laid', () => createRowTool(world, () => [32, 3, 26]).open('kopp')],
		['a robot does a row', () => startRow(world)],
		['a race goes on', () => apply(world, { t: 'startRace', kind: 'tower', level: 0 })]
	];
	it.each(busy)('never comes while %s', (_, begin) => {
		begin();
		const { tool, run } = setup();
		expect(run(1000)).toBeNull();
		expect(tool.ask()).toBe(false);
	});

	it('waits a moment after the child was busy', () => {
		const { run } = setup();
		view.menu = true;
		run(1000);
		closePanels();
		expect(run(1000)).toBe(5);
	});

	it('is not asked when there is nothing left to learn today', () => {
		view.learning = {};
		const far = { box: 1, due: '9999-01-01', seen: 1, right: 1 };
		for (const l of 'AIU') view.learning[l] = far;
		expect(setup().run(1000)).toBeNull();
	});
});

it('asks for a word every other time, once there are words to ask', () => {
	let words = 0;
	const { tool } = setup(null, () => ++words > 0);
	const asked = [1, 2, 3, 4].map(() => {
		tool.ask();
		const what = view.letter ? 'letter' : 'word';
		closePanels();
		return what;
	});
	expect(asked).toEqual(['word', 'letter', 'word', 'letter']);
	view.learning = {};
	for (const l of 'AIU') view.learning[l] = { box: 1, due: '9999-01-01', seen: 1, right: 1 };
	expect([tool.ask(), tool.ask(), words]).toEqual([true, true, 4]); // no letter is due: words only
});

describe('the answer', () => {
	it('says the question and then the sound', async () => {
		const { tool, said } = setup();
		tool.ask();
		await Promise.resolve();
		expect(said).toEqual(['kopp.whichLetter', 'letter.a']);
	});

	it('lets the right letter land on the island, and remembers it', async () => {
		const { tool, said, sent, blocks } = setup();
		tool.ask();
		await tool.choose('A');
		expect(blocks()).toEqual(['A']);
		expect(sent).toEqual([['A', true]]);
		expect(view.learning!.A).toMatchObject({ box: 1, seen: 1, right: 1 });
		expect(view.letter).toBeNull();
		expect(said.at(-1)).toBe('landed');
	});

	it('costs nothing when it is wrong: the right one sounds, and the game goes on', async () => {
		const { tool, said, sent, blocks } = setup();
		const before = JSON.stringify([...world.objects.values()]);
		tool.ask();
		await Promise.resolve();
		await tool.choose('U');
		expect(said).toEqual(['kopp.whichLetter', 'letter.a', 'letter.a']);
		expect(sent).toEqual([['A', false]]);
		expect(blocks()).toEqual([]);
		expect(JSON.stringify([...world.objects.values()])).toBe(before);
		expect(view.letter).toBeNull();
	});

	it('counts only the first tap', async () => {
		const waits: (() => void)[] = [];
		const { tool, sent } = setup(waits);
		tool.ask();
		void tool.choose('U');
		void tool.choose('A');
		expect(sent).toEqual([['A', false]]);
	});

	it('lands without the flight when a panel was opened meanwhile', async () => {
		const waits: (() => void)[] = [];
		const { tool, blocks } = setup(waits);
		tool.ask();
		const done = tool.choose('A');
		closePanels();
		waits[0]();
		await done;
		expect(waits).toHaveLength(1);
		expect(blocks()).toEqual(['A']);
	});
});

describe("Piilu's mistake", () => {
	beforeEach(() => {
		view.learning = {};
		for (const l of 'AIUMLSN') view.learning[l] = { box: 4, due: '2026-01-01', seen: 4, right: 4 };
	});

	it('is every fourth question', () => {
		const { tool } = setup();
		const slips = [1, 2, 3, 4, 5, 6, 7, 8].map(() => {
			tool.ask();
			const slip = Boolean(view.letter?.slip);
			closePanels();
			return slip;
		});
		expect(slips).toEqual([false, false, false, true, false, false, false, true]);
	});

	it.each([true, false])('is put right, and Piilu says thank you (right: %s)', async (right) => {
		const { tool, said, sent, blocks } = setup();
		tool.ask(true);
		const { letter, slip } = view.letter!;
		await Promise.resolve();
		expect(said[0]).toBe('piilu.thisLetter');
		expect(said[1]).toMatch(/^letter\./);
		await tool.choose(right ? letter : slip!.wrong);
		expect(said).toContain('piilu.thanksLetter');
		expect(sent).toEqual([[letter, right]]);
		expect(blocks()).toEqual(right ? [letter] : []);
	});

	it('does not come while too little is learnt: a letter is asked instead', () => {
		view.learning = {};
		const { tool } = setup();
		expect(tool.ask(true)).toBe(true);
		expect(view.letter!.slip).toBeUndefined();
	});
});
