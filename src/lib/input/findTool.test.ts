import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Car } from '#lib/shared/garage.ts';
import { closePanels, nothingOpen, view } from '#lib/game.svelte.ts';
import { createHub } from '#lib/server/together.ts';
import { defOf } from '#lib/sim/catalog/index.ts';
import { ALL_LETTERS, ROUND, wordOf, type Reads } from '#lib/shared/find.ts';
import type { Hear, Say } from '#lib/shared/together.ts';
import { createWorld } from '#lib/sim/island.ts';
import { wake } from '#lib/sim/life.ts';
import { toSave } from '#lib/sim/serialize.ts';
import type { Together } from '#lib/together.ts';
import { createFindTool } from './findTool.ts';

const { said } = vi.hoisted(() => ({ said: [] as string[] }));
vi.mock('#lib/audio/voice.ts', () => ({
	voice: { say: (id: string) => said.push(id), hush() {} }
}));

/** This page and a friend's, through the real server. The friend is only what it hears and says. `slow`: words take a moment. */
function setup(friendReads: Reads = null, slow = false) {
	const world = createWorld(2026);
	wake(world);
	const saved = () => JSON.stringify(toSave(world, ''));
	const hub = createHub();
	const mine: Hear[] = [];
	const theirs: Hear[] = [];
	const join = (id: string, tell: (m: Hear) => void) =>
		hub.join({ id, world: id, guest: false, close() {}, tell })!;
	const say = async (msg: Say) => {
		if (slow) await null;
		return hub.say('me', msg);
	};
	const tool = createFindTool(world, () => {}, { say } as Together);
	join('me', (m) => (mine.push(m), tool.hear(m)));
	const friendGoes = join('friend', (m) => theirs.push(m));
	const runner = (reads: Reads) => ({
		look: 2,
		color: 3,
		level: 0,
		goal: 1,
		reads,
		car: Car.parse({})
	});
	hub.say('me', { t: 'invite', kind: 'find', road: 'forest', runner: runner(ALL_LETTERS) });
	hub.say('friend', { t: 'invite', kind: 'find', road: 'forest', runner: runner(friendReads) });
	const last = <T extends Hear['t']>(heard: Hear[], t: T) =>
		heard.findLast((m) => m.t === t) as Extract<Hear, { t: T }>;
	const things = () => [...world.objects.values()].filter((o) => o.id.startsWith('find-'));
	const thing = (word: string) => things().find((o) => wordOf(defOf(o.defId)!) === word)!;
	return { hub, world, saved, tool, mine, theirs, last, things, thing, friendGoes };
}

beforeEach(() => {
	closePanels();
	said.length = 0;
});

describe('a round of "Loe ja leia"', () => {
	it('of six words changes the roles each time, and afterwards the island is as it was', () => {
		const { hub, world, saved, tool, mine, theirs, last, things, thing } = setup();
		const before = saved();
		for (let n = 0; n < ROUND; n++) {
			expect(view.find).toMatchObject({ n, cheer: n > 0 });
			tool.frame(1);
			tool.frame(2);
			expect(view.find!.cheer).toBe(false);
			if (n % 2 === 0) {
				// This player reads: there is nothing to see of it.
				expect(view.find!.word).toBe(last(mine, 'read').word);
				expect(things()).toEqual([]);
				const { things: choice } = last(theirs, 'seek');
				const def = choice.find((id) => wordOf(defOf(id)!) === view.find!.word)!;
				hub.say('friend', { t: 'tap', n, def });
			} else {
				expect(view.find!.word).toBeNull();
				expect(things()).toHaveLength(last(mine, 'seek').things.length);
				tool.tap(thing(last(theirs, 'read').word).id);
			}
		}
		tool.frame(3);
		expect(view.find!.over).toHaveLength(ROUND);
		expect(last(theirs, 'foundAll').things).toEqual(view.find!.over);
		expect(nothingOpen()).toBe(false); // the picture is up
		expect([world.find, saved()]).toEqual([null, before]);
		expect(said).toEqual(['kopp.readIt', 'kopp.findIt', 'kopp.foundAll']);
		tool.leave();
		expect(view.find).toBeNull();
		expect(theirs.some((m) => m.t === 'left')).toBe(false); // it was over
	});

	it('neither page hears what the other one has to tell', () => {
		const { hub, tool, mine, theirs, last, thing } = setup();
		const { word } = last(mine, 'read');
		expect(JSON.stringify(theirs)).not.toContain(word);
		expect(mine.some((m) => m.t === 'seek')).toBe(false);
		const seek = last(theirs, 'seek');
		hub.say('friend', {
			t: 'tap',
			n: 0,
			def: seek.things.find((d) => wordOf(defOf(d)!) === word)!
		});
		const next = last(theirs, 'read').word;
		expect(JSON.stringify(mine)).not.toContain(next);
		tool.frame(3);
		expect(thing(next)).toBeDefined();
	});

	it('after two wrong ones the first letter is over the right thing, and nothing is lost', () => {
		const { hub, tool, theirs, last, things, thing } = setup();
		const { word } = view.find!;
		const { things: choice } = last(theirs, 'seek');
		hub.say('friend', { t: 'tap', n: 0, def: choice.find((d) => wordOf(defOf(d)!) === word)! });
		tool.frame(3);
		const right = thing(last(theirs, 'read').word);
		const wrong = things().filter((o) => o !== right);
		tool.tap(wrong[0].id);
		expect(view.find!.help).toBeNull();
		tool.tap(wrong[1].id);
		expect(view.find).toMatchObject({
			n: 1,
			help: { id: right.id, letter: last(theirs, 'read').word[0] }
		});
		tool.tap(right.id);
		tool.tap(right.id); // twice
		expect(view.find).toMatchObject({ n: 2, help: null, cheer: true });
	});

	it('when the friend goes in the middle, there is a kind line and the island', () => {
		const { world, saved, tool, friendGoes } = setup();
		const before = saved();
		friendGoes();
		expect(said.at(-1)).toBe('kopp.friendLeft');
		expect([view.find, world.find, saved()]).toEqual([null, null, before]);
		tool.frame(5); // nothing comes later
		expect(view.find).toBeNull();
	});

	it('when this player leaves, the friend hears it', () => {
		const { tool, theirs, world } = setup();
		tool.leave();
		expect(theirs.at(-1)).toEqual({ t: 'left' });
		expect([view.find, world.find]).toEqual([null, null]);
	});

	it('does not begin when the time of this player is up', async () => {
		view.ending = true;
		const { theirs, world } = setup(null, true);
		await null;
		view.ending = false;
		expect([view.find, world.find]).toEqual([null, null]);
		expect(theirs.at(-1)).toEqual({ t: 'left' });
	});

	it('waits until both know enough letters', () => {
		const { world, theirs } = setup('AIU');
		expect(theirs.at(-1)).toEqual({ t: 'fewLetters' });
		expect(said).toEqual(['kopp.moreLetters']);
		expect([view.find, world.find]).toEqual([null, null]);
	});
});
