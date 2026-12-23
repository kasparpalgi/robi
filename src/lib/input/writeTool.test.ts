import { beforeEach, describe, expect, it } from 'vitest';
import { closePanels, view } from '#lib/game.svelte.ts';
import { LETTERS } from '#lib/shared/learning.ts';
import type { HeardOrder } from '#lib/sim/robots/hear.ts';
import { createWriteTool, mayWrite } from './writeTool.ts';

const setup = () => {
	const said: string[] = [];
	const sent: [string, boolean][] = [];
	const orders: HeardOrder[] = [];
	const landed: string[] = [];
	const tool = createWriteTool({
		say: (id) => said.push(id),
		saying: async (id) => said.push(id),
		send: (what, right) => sent.push([what, right]),
		show: (order) => (closePanels(), orders.push(order)),
		land: (def) => Boolean(landed.push(def)),
		wait: () => Promise.resolve()
	});
	const type = (word: string) => [...word].map(tool.press);
	return { tool, type, said, sent, orders, landed };
};
const settle = () => new Promise((r) => setTimeout(r));
const TODAY = '2020-01-01'; // long due

beforeEach(() => {
	closePanels();
	const letter = { box: 2 as const, due: TODAY, seen: 2, right: 2 };
	view.learning = Object.fromEntries(LETTERS.map((l) => [l, { ...letter }]));
	Object.assign(view, { reading: true, locked: [] });
});

describe("the child's own word", () => {
	it.each(['TORN', 'TRON'])('%s becomes the order for a tower', (word) => {
		const { tool, type, orders, sent } = setup();
		tool.open();
		type(word);
		tool.done();
		expect(orders).toMatchObject([{ robot: 'kopp', job: 'build', thing: 'tower' }]);
		expect(sent.map(([l]) => l).sort()).toEqual(['N', 'O', 'R', 'T']);
		expect(view.learning!.T.right).toBe(3);
	});

	it('that is an object lands beside the child', () => {
		const { tool, type, orders, landed } = setup();
		tool.open();
		type('KIVI');
		tool.done();
		expect([orders, landed, view.writing]).toEqual([[], ['rock'], null]);
	});

	it('that nobody knows stays, to be changed, and is no answer', () => {
		const { tool, type, said, sent } = setup();
		tool.open();
		tool.done(); // nothing written yet
		type('ÖÖÖ');
		tool.done();
		expect(said.at(-1)).toBe('kopp.unknownWord');
		tool.erase();
		expect(view.writing!.slots).toEqual(['Ö', 'Ö']);
		expect(sent).toEqual([]);
	});
});

describe('the word that Kopp asks for', () => {
	/** PUU has been right once, so the whole of it is asked. */
	const whole = () => (view.learning!.PUU = { box: 1, due: TODAY, seen: 1, right: 1 });

	it('is said, written letter by letter, and made', async () => {
		whole();
		const { tool, type, said, sent, orders } = setup();
		expect(tool.ask()).toBe(true);
		await settle();
		expect(said).toEqual(['kopp.writeWord', 'obj.tree']);
		expect(type('PUU')).toEqual([true, true, true]);
		await settle();
		expect(sent).toEqual([
			['P', true],
			['U', true],
			['U', true],
			['PUU', true]
		]);
		expect(said.slice(2)).toEqual(['letter.p', 'letter.u', 'letter.u', 'obj.tree']);
		expect(orders).toMatchObject([{ robot: 'tilk', thing: 'tree' }]);
	});

	it('only wobbles at a wrong letter, and helps after two', async () => {
		whole();
		const { tool, type, said, sent } = setup();
		tool.ask();
		await settle();
		expect(type('AP')).toEqual([false, true]); // one slip does not count
		expect(type('AA')).toEqual([false, false]);
		expect(said.at(-1)).toBe('letter.u');
		type('UU');
		await settle();
		expect(sent).toEqual([
			['P', true],
			['U', false],
			['U', true],
			['PUU', false]
		]);
	});

	it('misses one letter the first time', async () => {
		const { tool, said } = setup();
		tool.ask();
		const { word, slots } = view.writing!;
		tool.press(word![slots.indexOf('')]);
		await settle();
		expect(said[0]).toBe('kopp.missingLetter');
		expect(view.learning![word!]).toMatchObject({ box: 1, right: 1 });
	});

	it('makes nothing when the child has gone on to something else', async () => {
		whole();
		const { tool, type, orders } = setup();
		tool.ask();
		type('PUU');
		closePanels();
		await settle();
		expect(orders).toEqual([]);
	});

	it('goes away when nobody writes, but ⌨️ stays', () => {
		const { tool } = setup();
		tool.ask();
		for (let i = 0; i < 31; i++) tool.frame(1);
		expect(view.writing).toBeNull();
		tool.open();
		for (let i = 0; i < 100; i++) tool.frame(1);
		expect(view.writing).not.toBeNull();
	});
});

it('waits until the child knows every letter', () => {
	expect(mayWrite()).toBe(true);
	view.learning!.Ü.right = 1;
	expect(mayWrite()).toBe(false);
	expect(setup().tool.ask()).toBe(false);
	view.learning = null;
	expect(mayWrite()).toBe(false);
});
