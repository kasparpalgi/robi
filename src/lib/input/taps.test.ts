import { expect, test, vi } from 'vitest';
import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import { playAs } from '#lib/me.ts';
import { apply } from '#lib/sim/commands.ts';
import { startQuest } from '#lib/sim/quest/quest.ts';
import { grass } from '#lib/sim/match/field.ts';
import { startMatch } from '#lib/sim/match/match.ts';
import { startTag } from '#lib/sim/tag/tag.ts';
import { startVoyage } from '#lib/sim/voyage/voyage.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { newPlayer } from '#lib/sim/players.ts';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { blockAt, setObject } from '#lib/sim/world.ts';
import { createMatchTool } from './matchTool.ts';
import { createQuestTool } from './questTool.ts';
import { createRideTool } from './rideTool.ts';
import { createTagTool } from './tagTool.ts';
import { createTaps } from './taps.ts';
import { createVoyageTool } from './voyageTool.ts';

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
	const taps = createTaps(
		world,
		renderer,
		tool,
		orders,
		diary,
		find,
		quest,
		match,
		{} as Args[8],
		{} as Args[9],
		{} as Args[10]
	);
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

test('in a car a tap drives there, one on the car gets out, and a guest only sits beside', () => {
	const world = flatWorld();
	const at = [34, 1, 32];
	setObject(world, 'car', { id: 'car', defId: 'car', at, rot: 0, size: 'M', colors: [] } as never);
	let [id, cell]: [string | null, number[] | null] = [null, [40, 1, 40]];
	const select = vi.fn();
	const renderer = { pickObject: () => id, pick: () => cell } as unknown as Args[1];
	const ride = createRideTool(world, renderer, select);
	expect(ride.tap(1, 1)).toBe(false); // on foot it is a tap like any other
	const sit = { t: 'tapObject', id: 'car' } as const;
	apply(world, sit);
	expect(ride.tap(1, 1)).toBe(true);
	expect(p1(world).path.at(-1)).toEqual([40, 1, 40]);

	world.players.set('p2', newPlayer([36.5, 1, 32.5]));
	[view.visitor, id, cell] = [true, 'car', null];
	playAs('p2');
	expect(ride.tap(1, 1)).toBe(true);
	expect(world.players.get('p2')!.seat).toEqual({ in: 'car', wheel: false });
	expect(ride.tap(1, 1)).toBe(true);
	expect(world.players.get('p2')!.seat).toBeNull();
	expect(select).not.toHaveBeenCalled();
	[view.visitor] = [false];
	playAs('p1');
	ride.out();
	expect(p1(world).seat).toBeNull();
	expect(select).toHaveBeenCalledWith('car');

	view.visitor = true;
	playAs('p2');
	expect(ride.tap(1, 1)).toBe(false); // nobody drives it
	view.visitor = false;
	playAs('p1');
});

test('on the second island a tap on the ship sails home, one on the sledge goes sledging, and the rest is as at home', () => {
	const world = flatWorld();
	startVoyage(world, 'p1');
	let thing: string | null = 'ship';
	const voyage = createVoyageTool(world, { pickObject: () => thing } as never, {
		select: () => {}
	});
	expect(voyage.tap(1, 1)).toBe(true); // at sea nothing happens
	expect(world.voyage!.step).toBe('out');
	world.voyage!.step = 'here';
	for (thing of [null, 'far-swing']) expect(voyage.tap(1, 1)).toBe(false);
	thing = 'sled';
	expect(voyage.tap(1, 1)).toBe(true);
	expect(world.voyage!.sleds).toEqual(['p1']);
	thing = 'ship';
	view.tool = 'build';
	expect(voyage.tap(1, 1)).toBe(false); // a block is on its way there
	view.tool = 'walk';
	expect(voyage.tap(1, 1)).toBe(true);
	expect(world.voyage!.step).toBe('back');

	const hush = vi.spyOn(voice, 'hush');
	voyage.heard({ t: 'voyageStep', step: 'here' });
	expect(hush).not.toHaveBeenCalled();
	voyage.heard({ t: 'voyageStep', step: 'back' }); // nothing about the ship is said at home
	expect(hush).toHaveBeenCalled();
});

test('on the second island a block goes where one builds, and Piilu says it once where nobody may', () => {
	const world = flatWorld();
	startVoyage(world, 'p1');
	world.voyage!.step = 'here';
	p1(world).pos = [22.5, 3, 46.5];
	const say = vi.spyOn(voice, 'say').mockReturnValue(undefined);
	say.mockClear();
	let block = [22, 2, 44];
	const renderer = {
		pickObject: () => null,
		pickAnimal: () => null,
		aim: () => ({ block, normal: [0, 1, 0] }),
		puff: () => {},
		ghost: () => {}
	} as unknown as Args[1];
	const placed = vi.fn();
	const none = {} as never;
	const voyage = createVoyageTool(world, renderer, { select: () => {} });
	const tool = { select: () => {}, tryTap: () => false } as unknown as Args[2];
	const quest = createQuestTool(world, () => {});
	const diary = { placed } as unknown as Args[4];
	const taps = createTaps(
		world,
		renderer,
		tool,
		none,
		diary,
		none,
		quest,
		none,
		none,
		none,
		voyage
	);
	view.tool = 'build';
	taps.tap(1, 1);
	expect(blockAt(world, 22, 3, 44)).toBeGreaterThan(0);
	expect(placed).not.toHaveBeenCalled(); // the pictures of the day are of home
	p1(world).pos = [30.5, 3, 52.5];
	block = [32, 2, 52];
	for (let i = 0; i < 3; i++) taps.tap(1, 1);
	expect(blockAt(world, 32, 3, 52)).toBe(0);
	expect(say.mock.calls).toEqual([['piilu.voyageKeep', 'piilu', true]]);
	view.tool = 'walk';
});
