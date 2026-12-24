import { beforeEach, describe, expect, it } from 'vitest';
import { closePanels, view } from '#lib/game.svelte.ts';
import { apply } from '#lib/sim/commands.ts';
import type { Card } from '#lib/sim/robots/row.ts';
import { flatWorld } from '#lib/sim/testing.ts';
import { TICK_SECONDS, step } from '#lib/sim/tick.ts';
import type { World } from '#lib/sim/world.ts';
import { createRowTool, type RowTool } from './rowTool.ts';

const card = (job: Card['job'], thing: string | null = null): Card => ({ job, thing, when: null });
const [plant, water, come] = [card('plant', 'carrot'), card('water'), card('come')];
const jobs = () => view.row?.cards.map((c) => c.job);
let world: World;
let tool: RowTool;

beforeEach(() => {
	closePanels();
	world = flatWorld();
	tool = createRowTool(world, () => [32, 1, 26]);
	tool.open('tilk');
	for (const c of [plant, water, come]) tool.add(c);
});

describe('laying the cards', () => {
	it('takes at most five', () => {
		for (let i = 0; i < 4; i++) tool.add(come);
		expect(jobs()).toEqual(['plant', 'water', 'come', 'come', 'come']);
	});

	it('swaps two cards with two taps, and takes one away', () => {
		tool.tap(0);
		tool.tap(1);
		expect(jobs()).toEqual(['water', 'plant', 'come']);
		tool.tap(4); // an empty place
		expect(view.row!.picked).toBeNull();
		tool.remove();
		expect(jobs()).toHaveLength(3);
		tool.tap(1);
		tool.remove();
		expect(jobs()).toEqual(['water', 'come']);
	});

	it('puts "kui …" on the next card', () => {
		tool.when('night');
		tool.when('night'); // changed my mind
		expect(view.row!.when).toBeNull();
		tool.when('thirsty');
		tool.add(water);
		expect(view.row!.cards.map((c) => c.when)).toEqual([null, null, null, 'thirsty']);
		expect(view.row!.when).toBeNull();
	});
});

describe('▶', () => {
	it('starts the row, and the cards come back when it is over', () => {
		tool.start();
		expect(world.row).toMatchObject({ robot: 'tilk', at: 0 });
		expect(view.row).toBeNull();
		for (let i = 0; i < 30_000 && world.row; i++) (step(world, TICK_SECONDS), tool.frame());
		tool.frame();
		expect(jobs()).toEqual(['plant', 'water', 'come']);
	});

	it('gives the cards back after ✋, but not over something else the child has opened', () => {
		tool.start();
		apply(world, { t: 'stopRobots' });
		tool.frame();
		expect(jobs()).toHaveLength(3);
		tool.start();
		view.catalog = true;
		apply(world, { t: 'stopRobots' });
		tool.frame();
		expect(view.row).toBeNull();
	});

	it('does nothing with too few cards', () => {
		tool.tap(0);
		tool.remove();
		tool.start();
		expect(world.row).toBeNull();
		expect(jobs()).toHaveLength(2);
	});
});
