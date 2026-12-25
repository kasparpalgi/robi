import { expect, test, vi } from 'vitest';
import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import { startQuest } from '#lib/sim/quest/quest.ts';
import { grass } from '#lib/sim/match/field.ts';
import { startMatch } from '#lib/sim/match/match.ts';
import { startTag } from '#lib/sim/tag/tag.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { setObject } from '#lib/sim/world.ts';
import { createMatchTool } from './matchTool.ts';
import { createQuestTool } from './questTool.ts';
import { createTagTool } from './tagTool.ts';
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
	const [orders, diary, find] = [{}, {}, {}] as [Args[3], Args[4], Args[5]];
	const [quest, match] = [{}, {}] as [Args[6], Args[7]];
	const taps = createTaps(world, renderer, tool, orders, diary, find, quest, match, {} as Args[8]);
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

test('in football a tap near the ball kicks it, and any other one walks', () => {
	const world = flatWorld();
	startMatch(world, 'p1');
	const { ball, mates } = world.match!;
	world.match!.step = 'play';
	const me = mates.find((m) => m.id === 'p1')!;
	const match = createMatchTool(world, () => {});
	const [x, y, z] = ball.pos.map(Math.floor);
	match.tap([x + 1, y, z]);
	expect(me.runs).toBe(true);
	match.tap([x + 4, y, z]);
	expect(me.runs).toBe(false);
	expect(p1(world).path.at(-1)).toEqual([x + 4, y, z]);
	match.tap(null);
	expect(p1(world).path.length).toBeGreaterThan(0);
});

test('in tag a tap near somebody clean runs after them, and any other one walks', () => {
	const world = flatWorld();
	spawnRobots(world);
	startTag(world, 'p1', 2);
	const me = world.tag!.mates[0];
	const tag = createTagTool(world, () => {});
	const [x, y, z] = world.robots[1].pos.map(Math.floor);
	tag.tap([x + 1, y, z]);
	expect(me.after).toBe('tilk');
	const corner = grass(world.tag!.at).min;
	tag.tap(corner);
	expect(me.after).toBeNull();
	expect(p1(world).path.at(-1)).toEqual(corner);
	me.jam = false;
	tag.tap([x + 1, y, z]);
	expect(me.after).toBeNull();
});
