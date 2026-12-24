import { expect, test, vi } from 'vitest';
import { view } from '#lib/game.svelte.ts';
import { flatWorld } from '#lib/sim/testing.ts';
import { setObject } from '#lib/sim/world.ts';
import { createTaps } from './taps.ts';

type Args = Parameters<typeof createTaps>;

test('a shut chest opens with 🧱 in hand, and an open one takes a block like anything else', () => {
	const world = flatWorld();
	const chest = { id: 'chest', defId: 'chest', at: [30, 1, 30], rot: 0, size: 'M', colors: [] };
	setObject(world, 'chest', chest as never);
	const tryTap = vi.fn(() => true);
	const aim = vi.fn(() => null);
	const renderer = { pickObject: () => 'chest', aim } as unknown as Args[1];
	const tool = { tryTap, select: () => {} } as unknown as Args[2];
	const taps = createTaps(world, renderer, tool, {} as Args[3], {} as Args[4], {} as Args[5]);
	view.tool = 'build';

	taps.tap(1, 1);
	expect(tryTap).toHaveBeenCalledTimes(1);
	expect(aim).not.toHaveBeenCalled();

	setObject(world, 'chest', { ...chest, state: { on: true } } as never);
	taps.tap(1, 1);
	expect(tryTap).toHaveBeenCalledTimes(1);
	expect(aim).toHaveBeenCalled();
	view.tool = 'walk';
});
