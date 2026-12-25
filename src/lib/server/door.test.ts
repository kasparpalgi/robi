import { describe, expect, it } from 'vitest';
import type { Order } from '#lib/shared/orders.ts';
import type { Hear, Say } from '#lib/shared/together.ts';
import type { Command } from '#lib/sim/commands.ts';
import { guestDoes } from './door.ts';
import { createHub } from './together.ts';

const face = { look: 2, color: 3 };

function house(allowed = true) {
	let time = 0;
	const hub = createHub(() => time);
	hub.guests(allowed);
	const open = (id: string, guest = false, was?: 'owner' | 'joined', me?: string) => {
		const heard: Hear[] = [];
		const leave = hub.join({
			id,
			world: 'main',
			guest,
			was,
			me,
			tell: (m) => heard.push(m),
			close() {}
		})!;
		return {
			heard,
			leave,
			say: (m: Say) => hub.say(id, m),
			last: <T extends Hear['t']>(t: T) =>
				heard.findLast((m) => m.t === t) as Extract<Hear, { t: T }> | undefined,
			orders: (): Order[] => heard.flatMap((m) => (m.t === 'turn' ? m.orders : []))
		};
	};
	type Page = ReturnType<typeof open>;
	const answer = (family: Page, yes: boolean) =>
		family.say({ t: 'letIn', n: family.last('knock')!.at!.n, yes });
	return {
		hub,
		open,
		answer,
		/** A guest knocks, is let in, and gets the world from `family`. */
		letIn(id: string, family: Page) {
			const g = open(id, true);
			g.say({ t: 'knock', face });
			answer(family, true);
			g.say({ t: 'enter', ...face });
			const { to, at } = family.last('give')!;
			family.say({ t: 'whole', to, at, world: '{}', turns: [] });
			return g;
		},
		pass(ms: number) {
			time += ms;
			hub.turn();
		}
	};
}

describe('a guest who wants to play on the island', () => {
	it('can not even ask while the parent’s switch is off', () => {
		const { open } = house(false);
		const [a, g] = [open('a'), open('g', true)];
		expect(g.last('door')).toEqual({ t: 'door', door: 'shut' });
		g.say({ t: 'knock', face });
		expect(a.last('knock')).toEqual({ t: 'knock', at: null });
		a.say({ t: 'letIn', n: 1, yes: true });
		expect(g.last('role')).toMatchObject({ role: 'visitor' });
	});

	it('asks the family, and plays only after ✔, never as the child', () => {
		const { open, answer } = house();
		const g = open('g', true);
		expect(g.last('door')).toMatchObject({ door: 'shut' }); // nobody is at home
		const a = open('a');
		expect(g.last('door')).toMatchObject({ door: 'open' });
		g.say({ t: 'knock', face });
		expect(g.last('door')).toMatchObject({ door: 'asked' });
		expect(a.last('knock')!.at).toMatchObject(face);
		g.say({ t: 'enter' });
		g.say({ t: 'letIn', n: a.last('knock')!.at!.n, yes: true }); // not by itself
		expect(a.last('give')).toBeUndefined();
		answer(a, true);
		expect(g.last('role')).toEqual({ t: 'role', role: 'playing', me: 'p2' });
		expect(g.last('door')).toMatchObject({ door: 'in' });
		expect(a.last('knock')).toEqual({ t: 'knock', at: null });
	});

	it('may ask again a minute after ✖, and can stop asking', () => {
		const { hub, open, answer, pass } = house();
		const [a, g] = [open('a'), open('g', true)];
		const live = () => (a.say({ t: 'here' }), g.say({ t: 'here' }), hub.sweep());
		g.say({ t: 'knock', face });
		g.say({ t: 'knock', face: null });
		expect(a.last('knock')!.at).toBeNull();
		expect(g.last('door')).toMatchObject({ door: 'open' });
		g.say({ t: 'knock', face });
		answer(a, false);
		expect(g.last('door')).toMatchObject({ door: 'shut' });
		g.say({ t: 'knock', face });
		expect(a.last('knock')!.at).toBeNull();
		for (let i = 0; i < 7; i++) (pass(10_000), live());
		expect(g.last('door')).toMatchObject({ door: 'open' });
	});

	it('four play at most, and more of the family still get in', () => {
		const { open, letIn } = house();
		const a = open('a');
		const guests = ['g1', 'g2', 'g3'].map((id) => letIn(id, a));
		expect(guests.map((g) => g.last('role')!.me)).toEqual(['p2', 'p3', 'p4']);
		expect(open('g4', true).last('door')).toMatchObject({ door: 'shut' });
		expect(open('b').last('role')).toEqual({ t: 'role', role: 'joined', me: 'p5' });
	});
});

describe('a guest on the island', () => {
	it('walks, washes and wears a hat. Whatever else it sends is refused', () => {
		const { open, letIn, pass } = house();
		const a = open('a');
		const g = letIn('g', a);
		const cmds: Command[] = [
			{ t: 'placeBlock', at: [1, 9, 1], block: 5 },
			{ t: 'removeBlock', at: [1, 1, 1] },
			{ t: 'placeObject', def: 'tree', at: [1, 3, 1], rot: 0, size: 'M', colors: [] },
			{ t: 'removeObject', id: 'o1' },
			{ t: 'tapObject', id: 'o1' },
			{ t: 'assignTask', robot: 'kopp', task: { cap: 'build', args: {} } },
			{ t: 'dropLetter', letter: 'A', at: [1, 3, 1], color: 1 },
			{ t: 'stopRobots' },
			{ t: 'undo' },
			{ t: 'redo' },
			{ t: 'answer', yes: true },
			{ t: 'startQuest' },
			{ t: 'leaveQuest' },
			{ t: 'walkTo', at: [30, 3, 30] },
			{ t: 'steer', x: 1, z: 0, jump: false },
			{ t: 'wash' },
			{ t: 'wear', hat: 1 },
			{ t: 'chooseAvatar', look: 1, color: 1 }
		];
		g.say({ t: 'here', asks: cmds.map((cmd, i) => ({ n: i + 1, cmd })) });
		pass(100);
		const by = a.orders().filter((o) => o.by === 'p2' && o.n);
		expect(by.map((o) => o.cmd.t)).toEqual(['walkTo', 'steer', 'wash', 'wear', 'chooseAvatar']);
		expect(cmds.filter(guestDoes)).toHaveLength(5);
		expect(g.orders()).toEqual(a.orders());
	});

	it('never gives the world to another page, and never gets the island', () => {
		const { hub, open, letIn } = house();
		const a = open('a');
		const g = letIn('g', a);
		const b = open('b');
		b.say({ t: 'enter' });
		expect(g.last('give')).toBeUndefined();
		g.say({ t: 'whole', to: 'p3', at: 0, world: '{"bad":1}', turns: [] });
		expect(b.last('whole')).toBeUndefined();
		a.leave(); // before b has got it
		expect(g.last('hold')).toBeUndefined();
		expect(g.last('give')).toBeUndefined();
		expect(hub.holds('main', 'g')).toBe(false);
		expect(g.last('role')).toMatchObject({ role: 'visitor' });
	});

	it('goes back to looking when the last of the family leaves, and stays while one is there', () => {
		const { open, letIn, pass } = house();
		const a = open('a');
		const b = open('b');
		b.say({ t: 'enter' });
		a.say({ t: 'whole', to: 'p2', at: 0, world: '{}', turns: [] });
		const [g, h] = [letIn('g', a), letIn('h', a)];
		a.leave();
		expect(b.last('hold')).toBeDefined();
		expect(g.last('role')).toMatchObject({ role: 'playing' });
		b.leave();
		for (const p of [g, h]) {
			expect(p.last('role')).toMatchObject({ role: 'visitor' });
			expect(p.last('door')).toMatchObject({ door: 'shut' });
		}
		const turns = g.heard.length;
		g.say({ t: 'here', asks: [{ n: 9, cmd: { t: 'wash' } }] });
		pass(100);
		expect(g.heard).toHaveLength(turns);
		expect(open('c').last('role')).toMatchObject({ role: 'owner' });
		expect(g.last('door')).toMatchObject({ door: 'open' }); // it has to ask again
	});

	it('need not ask again when only its own connection broke', () => {
		const { open, letIn } = house();
		const a = open('a');
		letIn('g', a).leave();
		const back = open('g', true, undefined, 'p2');
		expect(back.last('role')).toEqual({ t: 'role', role: 'playing', me: 'p2' });
		back.leave();
		expect(open('g', true, undefined, 'p1').last('role')).toMatchObject({ me: 'p2' }); // not the child
	});

	it('is out at once when the parent turns it off, and leaves nothing behind', () => {
		const { hub, open, letIn } = house();
		const a = open('a');
		const guests = [letIn('g', a), letIn('h', a)];
		hub.guests(false);
		for (const g of guests) {
			expect(g.last('role')).toMatchObject({ role: 'visitor' });
			expect(g.last('door')).toMatchObject({ door: 'shut' });
		}
		const parts = a.orders().filter((o) => o.cmd.t === 'part');
		expect(parts.map((o) => o.by)).toEqual(['p2', 'p3']);
		expect(a.last('alone')).toBeDefined();
	});
});
