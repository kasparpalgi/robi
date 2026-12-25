import { expect, test, vi } from 'vitest';
import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import { startQuest } from '#lib/sim/quest/quest.ts';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { setObject } from '#lib/sim/world.ts';
import { createQuestTool } from './questTool.ts';
import { createTaps } from './taps.ts';

type Args = Parameters<typeof createTaps>;

test('a shut chest opens with 🧱 in hand, and an open one takes a block like anything else', () => {
	const world = flatWorld();
	const chest = { id: 'chest', defId: 'chest', at: [30, 1, 30], rot: 0, size: 'M', colors: [] };
	setObject(world, 'chest', chest as never);
	const tryTap = vi.fn(() => true);
	const aim = vi.fn(() => null);
	const pickAnimal = () => null;
	const renderer = { pickObject: () => 'chest', pickAnimal, aim } as unknown as Args[1];
	const tool = { tryTap, select: () => {} } as unknown as Args[2];
	const [orders, diary, find, quest] = [{}, {}, {}, {}] as [Args[3], Args[4], Args[5], Args[6]];
	const taps = createTaps(world, renderer, tool, orders, diary, find, quest);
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

test('a tap washes an animal in jam with any tool in hand, and pets a clean one only with 👆', () => {
	const world = flatWorld();
	startQuest(world, 'p1');
	const [jammed, clean] = world.quest!.animals;
	clean.jam = 0;
	const jump = vi.fn();
	const say = vi.spyOn(voice, 'say').mockReturnValue(undefined);
	const quest = createQuestTool(world, jump);
	view.tool = 'build';
	expect(quest.tap(jammed.id)).toBe(true);
	expect(p1(world).wash?.id).toBe(jammed.id);
	expect(quest.tap(clean.id)).toBe(false); // the block goes where it was tapped
	view.tool = 'walk';
	expect(quest.tap(clean.id)).toBe(true);
	expect(jump).toHaveBeenCalledWith(clean.id);
	expect(say).toHaveBeenCalledWith(`friends.${clean.kind}`);
});
