import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Car } from '#lib/shared/garage.ts';
import { closePanels, nothingOpen, view } from '#lib/game.svelte.ts';
import { createHub } from '#lib/server/together.ts';
import { GOAL, HANDS, winnerOf, type Hand } from '#lib/shared/hands.ts';
import type { Hear, Say } from '#lib/shared/together.ts';
import { apply } from '#lib/sim/commands.ts';
import { createWorld } from '#lib/sim/island.ts';
import { wake } from '#lib/sim/life.ts';
import { createRng } from '#lib/sim/rng.ts';
import type { Together } from '#lib/together.ts';
import { createHandsTool } from './handsTool.ts';

const { said } = vi.hoisted(() => ({ said: [] as string[] }));
vi.mock('#lib/audio/voice.ts', () => ({
	voice: { say: (id: string) => said.push(id), hush() {} }
}));

const island = () => {
	const world = createWorld(2026);
	wake(world);
	return world;
};
const settle = () => new Promise((r) => setTimeout(r));

/** This page and a guest's, through the real server. The guest is only what it hears and says. `slow`: words take a moment. */
function setup(slow = false) {
	const world = island();
	const hub = createHub();
	const mine: Hear[] = [];
	const theirs: Hear[] = [];
	const say = async (msg: Say) => {
		if (slow) await null;
		return hub.say('me', msg);
	};
	const tool = createHandsTool(world, () => {}, { say } as Together);
	const join = (id: string, tell: (m: Hear) => void) =>
		hub.join({ id, world: 'main', guest: id !== 'me', close() {}, tell })!;
	join('me', (m) => (mine.push(m), tool.hear(m)));
	const friendGoes = join('friend', (m) => theirs.push(m));
	const runner = { look: 2, color: 3, level: 0, goal: 1, reads: null, car: Car.parse({}) };
	const invite = () => {
		hub.say('me', { t: 'invite', kind: 'hands', road: 'forest', runner });
		hub.say('friend', { t: 'invite', kind: 'hands', road: 'forest', runner });
	};
	const friend = (n: number, hand: Hand) => hub.say('friend', { t: 'hand', n, hand });
	return { hub, world, tool, mine, theirs, friend, friendGoes, invite };
}
const watch = (tool: ReturnType<typeof createHandsTool>) => {
	for (let i = 0; i < 4; i++) tool.frame(3); // the count of three, and the look at the hands
};

beforeEach(() => {
	closePanels();
	said.length = 0;
});

describe('rock, paper, scissors with a friend', () => {
	it('neither page hears what the other one has chosen before its own is in', () => {
		const { tool, mine, theirs, friend, invite } = setup();
		invite();
		let before = JSON.stringify(mine);
		friend(0, 'scissors');
		expect(JSON.stringify(mine)).toBe(before); // nothing at all
		expect(view.hands).toMatchObject({ step: 'choose', hands: [null, null] });
		tool.choose('rock');
		expect(mine.at(-1)).toMatchObject({ t: 'thrown', hands: ['rock', 'scissors'], wins: [1, 0] });
		expect(theirs.at(-1)).toMatchObject({ t: 'thrown', hands: ['scissors', 'rock'], wins: [0, 1] });
		watch(tool);

		before = JSON.stringify(theirs);
		tool.choose('paper');
		expect(JSON.stringify(theirs)).toBe(before);
		expect(view.hands).toMatchObject({ step: 'wait', hands: ['paper', null] });
	});

	it('shows both on the count of three, up to three wins, and then again or back', () => {
		const { tool, theirs, friend, invite } = setup();
		invite();
		friend(0, 'rock');
		tool.choose('rock');
		expect(view.hands).toMatchObject({ step: 'count', beat: 0, hands: ['rock', null] });
		tool.frame(1);
		tool.frame(1);
		expect(view.hands).toMatchObject({ step: 'count', beat: 2 });
		tool.frame(1);
		expect(view.hands).toMatchObject({ step: 'show', hands: ['rock', 'rock'], wins: [0, 0] });
		expect(said).toEqual(['hands.rock', 'hands.paper', 'hands.scissors', 'hands.tie']);
		tool.frame(3);
		for (let n = 1; n <= GOAL; n++) {
			expect(view.hands).toMatchObject({ step: 'choose', n });
			friend(n, 'paper');
			tool.choose('scissors');
			watch(tool);
		}
		expect(view.hands).toMatchObject({ step: 'over', wins: [GOAL, 0] });
		expect(said.at(-1)).toBe('kopp.handsOver');
		expect(nothingOpen()).toBe(false);
		invite(); // 🔁
		expect(view.hands).toMatchObject({ step: 'choose', n: 0, wins: [0, 0] });
		tool.leave();
		expect(view.hands).toBeNull();
		expect(theirs.at(-1)).toEqual({ t: 'left' });
	});

	it('when the friend goes, there is a kind line, but not after the end', () => {
		const one = setup();
		one.invite();
		one.friendGoes();
		expect([view.hands, said.at(-1)]).toEqual([null, 'kopp.friendLeft']);
		const two = setup();
		two.invite();
		for (let n = 0; n < GOAL; n++) {
			two.friend(n, 'paper');
			two.tool.choose('scissors');
			if (n < GOAL - 1) watch(two.tool);
		}
		two.friendGoes(); // while the last hands are still to be shown
		two.tool.hear({ t: 'left' });
		watch(two.tool);
		expect(view.hands?.step).toBe('over');
	});

	it('ends when somebody begins football for everybody, and does not begin during it', async () => {
		const { tool, world, theirs, invite } = setup(true);
		invite();
		expect(apply(world, { t: 'startMatch' })).toMatchObject({ ok: true });
		tool.frame(0.1);
		await settle();
		expect([view.hands, theirs.at(-1)]).toEqual([null, { t: 'left' }]);
		invite();
		await settle();
		expect([view.hands, theirs.at(-1)]).toEqual([null, { t: 'left' }]);
	});

	it('gives the buttons back when the choice did not arrive', async () => {
		const tool = createHandsTool(island(), () => {}, { say: async () => false } as unknown as Together); // prettier-ignore
		tool.hear({
			t: 'hands',
			friend: { look: 1, color: 1, level: 0, goal: 1, reads: null, car: Car.parse({}) }
		});
		tool.choose('rock');
		expect(view.hands?.step).toBe('wait');
		await settle();
		expect(view.hands?.step).toBe('choose');
	});
});

describe('against Piilu', () => {
	it('needs no server, and he chooses by chance and says so', () => {
		const shown: Hand[] = [];
		let [won, lost] = [0, 0];
		const tool = createHandsTool(island(), () => {}, undefined, createRng(7));
		for (let game = 0; game < 40; game++) {
			tool.robot();
			expect(said.at(-1)).toBe('piilu.handsChance');
			const step = () => view.hands!.step;
			while (step() !== 'over') {
				tool.choose('rock');
				expect(view.hands!.hands).toEqual(['rock', null]);
				for (let i = 0; i < 3; i++) tool.frame(1);
				const theirs = view.hands!.hands[1]!;
				shown.push(theirs);
				const winner = winnerOf(['rock', theirs]);
				tool.hear({ t: 'left' }); // a lost connection is nothing to him
				tool.frame(3);
				if (step() !== 'over') continue;
				if (winner === 0) won++;
				else lost++;
			}
			expect(said.at(-1)).toMatch(/piilu\.hands(Won|Lost)/);
		}
		for (const hand of HANDS)
			expect(shown.filter((h) => h === hand).length / shown.length).toBeGreaterThan(0.25);
		expect(Math.min(won, lost)).toBeGreaterThan(8);
	});
});
