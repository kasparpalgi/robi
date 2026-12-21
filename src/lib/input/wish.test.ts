import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import type { PlanReply, TalkReply } from '#lib/server/ai/gateway.ts';
import { Plan } from '#lib/shared/plan.ts';
import { offlineMatch } from '#lib/sim/robots/offlineMatch.ts';
import { createWish } from './wish.ts';

const recorded = (name: string) =>
	Plan.parse(JSON.parse(readFileSync(`tests/fixtures/ai/${name}.json`, 'utf8')));
const WISH = 'Ma tahan lendavat autot';

let plan: PlanReply | null; // null: the server is away
let talk: TalkReply;
let sent: [url: string, body: Record<string, unknown>][];
const ui = {
	think: vi.fn(),
	say: vi.fn(),
	show: vi.fn(),
	place: vi.fn((): boolean | 'smaller' => true)
};
const fetch = vi.fn(async (url: string, init: { body: string }) => {
	sent.push([url, JSON.parse(init.body)]);
	const reply = url === '/api/ai/plan' ? plan : talk;
	return reply ? Response.json(reply) : new Response(null, { status: 502 });
});
let wishes: ReturnType<typeof createWish>;
beforeEach(() => {
	vi.clearAllMocks();
	sent = [];
	wishes = createWish({ ...ui, fetch: fetch as never });
});

it('reads back an order it knows, without asking the AI', async () => {
	expect(await wishes.ask('Kopp, ehita torn')).toBeNull();
	expect(ui.show).toHaveBeenCalledWith({ robot: 'kopp', job: 'build', thing: 'tower', params: {} });
	expect(sent).toEqual([]);
});

it('offers the closest thing in the words of the plan, and asks nothing more', async () => {
	plan = { plan: recorded('flying-car'), source: 'ai' };
	await wishes.ask(WISH);
	expect(ui.think.mock.calls).toEqual([['kopp', true], [null]]);
	expect(ui.place).toHaveBeenCalledWith(plan.plan);
	expect(ui.say.mock.calls).toEqual([[plan.plan!.say, 'kopp', 'kopp.preview']]);
});

it('shows a whole build and asks whether the spot is right', async () => {
	const full = offlineMatch('puumaja, bassein ja kolm liumäge')!.plan;
	plan = { plan: full, source: 'offline', line: 'kopp.ok1' };
	await wishes.ask('puumaja, bassein ja kolm liumäge');
	expect(ui.place).toHaveBeenCalledWith(full);
	expect(ui.say.mock.calls).toEqual([['kopp.ok1', 'kopp', 'kopp.preview'], ['kopp.preview']]);
	ui.place.mockReturnValueOnce('smaller');
	await wishes.ask('kaks lossi');
	expect(ui.say).toHaveBeenLastCalledWith('kopp.tooBig');
	ui.place.mockReturnValueOnce(false);
	await wishes.ask('kaks lossi');
	expect(ui.say).toHaveBeenLastCalledWith('kopp.noRoom');
});

it('lets a robot answer other words, and bring up an old build once a session', async () => {
	talk = { say: 'Mulle meeldib kollane!' };
	await wishes.ask('Mis su lemmikvärv on?', 'tilk');
	await wishes.ask('Tere!', 'tilk');
	expect(ui.say).toHaveBeenCalledWith(talk.say, 'tilk', 'tilk.notThat');
	expect(sent.map(([url, b]) => [url, b.robot, b.remember])).toEqual([
		['/api/ai/talk', 'tilk', true],
		['/api/ai/talk', 'tilk', false]
	]);
	wishes = createWish({ ...ui, fetch: fetch as never });
	wishes.recalled(); // "Eile ehitasime koos torni!": it was said already
	await wishes.ask('Tere!');
	expect(sent.at(-1)![1].remember).toBe(false);
});

it('asks for a plan when the talk was a wish', async () => {
	talk = { wish: true };
	plan = { plan: recorded('flying-car'), source: 'ai' };
	await wishes.ask('üks lennuk oleks tore');
	expect(sent.map(([url]) => url)).toEqual(['/api/ai/talk', '/api/ai/plan']);
	expect(ui.place).toHaveBeenCalled();
});

it('gives back the fixed line when nobody could answer, and says so when something broke', async () => {
	plan = { offline: true, plan: null, line: 'kopp.aiOff' };
	expect(await wishes.ask(WISH)).toBe('kopp.aiOff');
	plan = { blocked: true, line: 'kopp.notThat' };
	expect(await wishes.ask(WISH)).toBeNull();
	expect(ui.say).toHaveBeenLastCalledWith('kopp.notThat');
	plan = null;
	expect(await wishes.ask(WISH, 'piilu')).toBeNull();
	expect(ui.say).toHaveBeenLastCalledWith('piilu.failed');
	expect(ui.think).toHaveBeenLastCalledWith(null);
});

it('says after 8 seconds that it is still thinking', async () => {
	vi.useFakeTimers();
	fetch.mockReturnValueOnce(new Promise(() => {}));
	void wishes.ask(WISH);
	await vi.advanceTimersByTimeAsync(7900);
	expect(ui.say).not.toHaveBeenCalled();
	await vi.advanceTimersByTimeAsync(200);
	expect(ui.say).toHaveBeenCalledWith('kopp.stillThinking');
	vi.useRealTimers();
});
