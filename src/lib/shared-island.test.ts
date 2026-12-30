import { afterEach, describe, expect, it } from 'vitest';
import { act, giveThrough, me, meDrawn, playAs } from '#lib/me.ts';
import { createHub } from '#lib/server/together.ts';
import { Say, type Hear } from '#lib/shared/together.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import type { Command, Result } from '#lib/sim/commands.ts';
import { createWorld } from '#lib/sim/island.ts';
import { wake } from '#lib/sim/life.ts';
import { cellOf } from '#lib/sim/path.ts';
import { playerOf } from '#lib/sim/players.ts';
import { goalOf } from '#lib/sim/race.ts';
import { createRng } from '#lib/sim/rng.ts';
import { findSite, planAt } from '#lib/sim/robots/site.ts';
import { groundAt } from '#lib/sim/robots/walk.ts';
import { toSave } from '#lib/sim/serialize.ts';
import { SECRETS } from '#lib/sim/voyage/isle.ts';
import { hashWhole } from '#lib/sim/whole.ts';
import { blockAt, buildingBlock, drainEvents, emptyWorld, type World } from '#lib/sim/world.ts';
import { createSharedIsland, type SharedIsland } from './shared-island.ts';

// Whole pages without a screen: each with its own world, on a network that takes its time, through the real hub.

const FRAME = 50; // ms

interface Page {
	world: World;
	me: string;
	offline: boolean;
	running: boolean;
	holds: boolean;
	hears: Hear['t'][];
	island: SharedIsland;
	/** Runs something as this page: `me` is one for each page. */
	as<T>(go: () => T): T;
	give(cmd: Command): { is?: Result };
	connect(was?: 'owner' | 'joined'): void;
}

function house(delay = 100) {
	let time = 1_000_000;
	const hub = createHub(() => time);
	const mail: { at: number; go: () => void }[] = [];
	const post = (go: () => void) => mail.push({ at: time + delay, go });
	const pages: Page[] = [];

	function page(id: string, world: World, guest = false): Page {
		const p: Page = {
			world,
			me: 'p1',
			offline: false,
			holds: true,
			hears: [],
			island: createSharedIsland(
				world,
				(msg) =>
					new Promise((done) => {
						if (p.offline) return done(false);
						const said = Say.parse(JSON.parse(JSON.stringify(msg)));
						post(() => {
							const ok = hub.say(id, said);
							post(() => done(ok));
						});
					})
			),
			as(go) {
				playAs(p.me);
				giveThrough(p.island.give);
				return go();
			},
			give(cmd) {
				const answer: { is?: Result } = {};
				p.as(() => act(world, cmd, (r) => (answer.is = r)));
				return answer;
			},
			connect(was) {
				hub.join({
					id,
					world: 'main',
					guest,
					was,
					me: was && p.me,
					close() {},
					tell(msg) {
						const text = JSON.stringify(msg);
						if (msg.t === 'role' && !guest) {
							p.me = msg.me;
							p.holds = msg.role === 'owner';
						}
						if (p.offline) return;
						post(() => {
							const heard = JSON.parse(text) as Hear;
							p.hears.push(heard.t);
							if (heard.t === 'hold') p.holds = true;
							const first = heard.t === 'role' && !was && !guest;
							if (!first) p.as(() => p.island.hear(heard as Parameters<typeof p.island.hear>[0]));
							if (guest) p.me = me; // the island has changed it
						});
					}
				});
			},
			running: true
		};
		pages.push(p);
		return p;
	}

	async function pass(seconds: number, each: (t: number) => void = () => {}) {
		for (let i = 0; i < (seconds * 1000) / FRAME; i++) {
			time += FRAME;
			each(i);
			for (const m of mail.splice(0)) {
				if (m.at <= time) m.go();
				else mail.push(m);
			}
			if (time % 100 === 0) hub.turn();
			if (time % 5000 === 0) hub.sweep();
			for (const p of pages) {
				if (!p.running) continue;
				if (time % 200 === 0) p.as(() => p.island.beat());
				p.as(() => p.island.frame(FRAME / 1000));
				drainEvents(p.world);
			}
			for (let k = 0; k < 6; k++) await Promise.resolve();
		}
	}

	return {
		hub,
		pass,
		/** The first page, on a living island. */
		first() {
			const world = createWorld(2026);
			wake(world);
			const p = page('first', world);
			p.connect();
			return p;
		},
		/** Another page comes. */
		async second(id = 'second') {
			const p = page(id, emptyWorld(0));
			p.running = false;
			p.connect();
			let there = false;
			void p.as(() => p.island.enter(3, 4)).then(() => (there = true));
			for (let i = 0; i < 100 && !there; i++) await pass(0.1);
			expect(there).toBe(true);
			p.running = true;
			return p;
		},
		/** A guest looks at a copy, knocks, and the child lets it in. */
		async guest(id = 'guest') {
			const world = createWorld(2026);
			wake(world);
			const p = page(id, world, true);
			p.connect();
			hub.guests(true);
			await pass(1);
			p.give({ t: 'chooseAvatar', look: 4, color: 5 });
			let n = 0;
			while (!p.island.shared() && ++n < 100) {
				hub.say(id, { t: 'knock', face: { look: 4, color: 5 } });
				hub.say('first', { t: 'letIn', n, yes: true });
				await pass(0.1);
			}
			expect(p.island.shared()).toBe(true);
			return p;
		},
		/** The server names nothing new for a second, so every page gets to the same tick. */
		async settle() {
			await pass(1);
			const { turn } = hub;
			hub.turn = () => {};
			await pass(1);
			hub.turn = turn;
			const [a, ...rest] = pages.filter((p) => !p.offline && p.running);
			for (const p of rest) {
				expect(p.world.time).toBe(a.world.time);
				expect(hashWhole(p.world)).toBe(hashWhole(a.world));
			}
		}
	};
}

const top = (world: World, x: number, z: number): Vec3 => [x, groundAt(world, x, z), z];
const near = (world: World, id: string, dx: number, dz: number) => {
	const [x, , z] = cellOf(playerOf(world, id).pos);
	return top(world, Math.min(60, Math.max(3, x + dx)), Math.min(60, Math.max(3, z + dz)));
};
const tower = (world: World): Command => {
	const cell = findSite(world, 'tower', [36, 3, 36])!;
	const { at } = planAt(world, 'tower', cell)!;
	return {
		t: 'assignTask',
		robot: 'kopp',
		task: { cap: 'build', args: { blueprint: 'tower', params: {}, at } }
	};
};
const built = (world: World) => world.blocks.reduce((n, b) => n + Number(b >= 1 && b <= 48), 0);

afterEach(() => {
	giveThrough(null);
	playAs('p1');
});

describe('one island on two computers', () => {
	it('with two at one of them: all three walk on both, and the pair leaves together', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		await pass(2);
		const b = await second();
		const face = { look: 5, color: 6 };
		expect(b.give({ t: 'pair', face }).is).toBeUndefined(); // it goes through the server
		await pass(1);
		expect([...a.world.players.keys()]).toEqual(['p1', 'p2', 'p2b']);
		const was = [...playerOf(a.world, 'p2b').pos];
		await pass(2, () => {
			b.give({ t: 'steer', x: 0, z: 1, jump: false });
			const mate = { t: 'steer', x: 0, z: -1, jump: false } as const;
			b.as(() => act(b.world, mate, undefined, true));
		});
		expect(playerOf(a.world, 'p2b').pos).not.toEqual(was);
		await settle();
		b.offline = true;
		b.running = false;
		await pass(35);
		expect([...a.world.players.keys()]).toEqual(['p1']);
	});

	it('the pair of the one who plays on alone stays', async () => {
		const { first, second, pass } = house();
		const a = first();
		a.give({ t: 'pair', face: { look: 5, color: 6 } });
		expect(a.world.players.has('p1b')).toBe(true);
		await pass(2);
		const b = await second();
		expect([...b.world.players.keys()].sort()).toEqual(['p1', 'p1b', 'p2']);
		b.running = false;
		b.offline = true;
		await pass(35);
		expect([...a.world.players.keys()]).toEqual(['p1', 'p1b']);
	});

	it(
		'is the same after ten minutes of life, whatever the two do',
		{ timeout: 120_000 },
		async () => {
			const { first, second, pass, settle } = house();
			const a = first();
			await pass(3);
			const b = await second();
			const rng = createRng(35);
			const play = (p: typeof a) => {
				const { world, me } = p;
				const at = near(world, me, rng.int(-6, 6), rng.int(-6, 6));
				const objects = [...world.objects.keys()];
				const some = [
					{ t: 'walkTo', at },
					{ t: 'steer', x: rng.next() - 0.5, z: rng.next() - 0.5, jump: rng.chance(0.3) },
					{ t: 'steer', x: 0, z: 0, jump: false },
					{ t: 'placeBlock', at, block: rng.int(1, 48) },
					{ t: 'placeObject', def: rng.pick(['tree', 'lamp', 'coop', 'swing']), at, rot: 0, size: 'M', colors: [] }, // prettier-ignore
					{ t: 'tapObject', id: rng.pick(objects) },
					{ t: 'removeBlock', at: [at[0], at[1] - 1, at[2]] },
					{ t: 'undo' },
					{ t: 'removeObject', id: rng.pick(objects) },
					{ t: 'answer', yes: rng.chance(0.5) },
					{ t: 'assignTask', robot: 'tilk', task: { cap: 'plant', args: { what: 'carrot', at } } },
					rng.chance(0.2) ? { t: 'stopRobots' } : tower(world)
				] as Command[];
				p.give(rng.pick(some));
			};
			for (let minute = 0; minute < 10; minute++) {
				await pass(60, () => {
					if (rng.chance(0.02)) play(a);
					if (rng.chance(0.02)) play(b);
				});
				await settle();
			}
			expect(built(a.world)).toBeGreaterThan(20);
			expect(b.hears.filter((t) => t === 'whole')).toHaveLength(1); // nothing had to be put right
		}
	);

	it('one who comes in the middle of a build sees it end the same way', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		await pass(1);
		a.give(tower(a.world));
		for (let i = 0; i < 200 && built(a.world) < 12; i++) await pass(0.1);
		expect(a.world.robots[0].queue[0]).toMatchObject({ cap: 'build' });
		const b = await second();
		expect(b.world.robots[0].queue[0]).toMatchObject({ cap: 'build' });
		expect(playerOf(b.world, 'p2').avatar).toEqual({ look: 3, color: 4 });
		await pass(30);
		await settle();
		expect(b.world.robots.some((r) => r.queue.some((j) => j.source === 'child'))).toBe(false);
		// ↶ takes the whole build away, but only for the one who ordered it.
		const all = built(a.world);
		b.give({ t: 'undo' });
		await settle();
		expect([built(a.world), built(b.world)]).toEqual([all, all]);
		a.give({ t: 'undo' });
		await settle();
		expect([built(a.world), built(b.world)]).toEqual([0, 0]);
	});

	it.each([
		['a block', (w: World) => void w.blocks.fill(5, 9000, 9001)],
		['where a robot is', (w: World) => void (w.robots[1].pos[0] += 1)],
		['an animal', (w: World) => void w.animals.pop()]
	])('a difference in %s is gone within 10 seconds', async (_, change) => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		await pass(7);
		await settle();
		change(b.world);
		expect(hashWhole(b.world)).not.toBe(hashWhole(a.world));
		await pass(9);
		expect(b.hears.filter((t) => t === 'whole').length).toBeGreaterThan(1);
		await settle();
		b.give({ t: 'placeBlock', at: near(b.world, 'p2', 2, 0), block: 5 });
		await settle();
		expect(built(a.world)).toBe(1);
	});
});

describe('what a player does on a shared island', () => {
	it('is answered by the server, in one order for both', async () => {
		const { first, second, pass } = house();
		const a = first();
		const b = await second();
		const at = near(a.world, 'p1', 3, 3);
		const [one, two] = [
			a.give({ t: 'placeBlock', at, block: 5 }),
			b.give({ t: 'placeBlock', at, block: 7 })
		];
		expect(one.is).toBeUndefined();
		await pass(1);
		expect(one.is!.ok).not.toBe(two.is!.ok);
		expect(blockAt(a.world, ...at)).toBe(one.is!.ok ? 5 : 7);
		expect(blockAt(b.world, ...at)).toBe(one.is!.ok ? 5 : 7);
	});

	it('shows its own walk at once, and ends where the world says', async () => {
		const { first, second, pass, settle } = house(150);
		first();
		const b = await second();
		await pass(1);
		const start = playerOf(b.world, 'p2').pos[0];
		const drawn = () => b.as(() => meDrawn(b.world).pos[0]);
		await pass(0.2, () => b.give({ t: 'steer', x: 1, z: 0, jump: false }));
		expect(drawn() - start).toBeGreaterThan(0.3);
		expect(playerOf(b.world, 'p2').pos[0]).toBe(start);
		let last = drawn();
		await pass(1, () => {
			b.give({ t: 'steer', x: 1, z: 0, jump: false });
			expect(drawn() - last).toBeGreaterThan(-0.3); // it does not jump back
			last = drawn();
		});
		b.give({ t: 'steer', x: 0, z: 0, jump: false });
		await settle();
		expect(drawn()).toBeCloseTo(playerOf(b.world, 'p2').pos[0], 5);
		expect(drawn() - start).toBeGreaterThan(3);
	});

	it('a race is only on its own page: the other one plays on, and the stars are for the one who ran', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		a.give({ t: 'startRace', kind: 'tower', level: 0 });
		expect(a.world.race).not.toBeNull();
		await pass(2);
		expect(b.world.race).toBeNull();
		expect(playerOf(b.world, 'p1').away).toBe(true); // it yawns
		b.give({ t: 'placeBlock', at: near(b.world, 'p2', 2, 2), block: 5 });
		await pass(1);
		expect(built(b.world)).toBe(1);
		for (let i = 0; i < 300 && a.world.race; i++) await pass(1); // the child stands still, and Kopp wins
		await pass(2);
		await settle();
		expect(playerOf(b.world, 'p1').away).toBe(false);
		expect(built(a.world)).toBe(1);
		expect([a, b].map((p) => p.world.challenge.tower.losses)).toEqual([1, 0]);
		expect(b.hears.filter((t) => t === 'whole')).toHaveLength(1);
	});

	it('two at one computer race: for the others both stand where they were, also when a key was held', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		const act2 = (cmd: Command) => a.as(() => act(a.world, cmd, undefined, true));
		a.give({ t: 'pair', face: { look: 3, color: 6 } });
		await settle();
		act2({ t: 'steer', x: 1, z: 0, jump: false });
		await pass(1);
		a.give({ t: 'startRace', kind: 'chest', level: 0, goal: 2, mate: 2 });
		expect(a.world.race!.sides[1].who).toBe('mate');
		await pass(1);
		const there = [...playerOf(b.world, 'p1b').pos];
		for (let i = 0; i < 300 && a.world.race; i++) {
			if (i % 5 === 0) act2({ t: 'walkTo', at: cellOf(goalOf(a.world.race, 1)) });
			await pass(1);
		}
		expect(a.world.race).toBeNull();
		await settle();
		expect(playerOf(b.world, 'p1b').pos).toEqual(there);
		expect(playerOf(a.world, 'p1b').pos).toEqual(there);
		expect(hashWhole(a.world)).toBe(hashWhole(b.world));
		expect(a.world.challenge.chest).toMatchObject({ won: 0, losses: 0 });
	});
});

describe('a guest whom the child has let in', () => {
	it('washes an animal on the child’s island, and both have the same island after the round', async () => {
		const { first, guest, pass, settle } = house();
		const a = first();
		const g = await guest();
		expect(g.me).toBe('p2');
		expect(playerOf(a.world, 'p2').avatar).toEqual({ look: 4, color: 5 });
		a.give({ t: 'startQuest' });
		await pass(1);
		for (const animal of a.world.quest!.animals) expect(animal.jam).toBeGreaterThan(0);
		const washed = new Set<string>();
		for (let i = 0; i < 400 && a.world.quest; i++) {
			if (!playerOf(g.world, g.me).wash) g.give({ t: 'wash' });
			await pass(1);
			for (const { by } of a.world.quest?.animals ?? []) if (by) washed.add(by);
		}
		expect([...washed]).toEqual(['p2']);
		expect(a.world.album.rounds).toBe(1);
		await settle();
		expect(g.world.album).toEqual(a.world.album);
		expect(g.hears.filter((t) => t === 'whole')).toHaveLength(1); // nothing had to be put right
	});

	it('changes nothing else there, also when it is sent by hand', async () => {
		const { first, guest, pass, settle } = house();
		const a = first();
		const g = await guest();
		a.give({ t: 'placeBlock', at: near(a.world, 'p1', 3, 0), block: 5 });
		await pass(1);
		const answers = [
			g.give({ t: 'placeBlock', at: near(g.world, 'p2', 2, 0), block: 7 }),
			g.give(tower(g.world)),
			g.give({ t: 'undo' })
		];
		await pass(5);
		expect(answers.map((x) => x.is)).toEqual([undefined, undefined, undefined]);
		await settle();
		expect([built(a.world), built(g.world)]).toEqual([1, 1]);
		expect(a.world.robots.some((r) => r.queue.some((j) => j.source === 'child'))).toBe(false);
		expect(g.give({ t: 'steer', x: 1, z: 0, jump: false }).is).toBeUndefined();
		await pass(1);
		expect(playerOf(a.world, 'p2').steer.x).toBe(1); // and it can still walk
	});

	it('looks at its own copy again when the child has gone, and comes back in', async () => {
		const { hub, first, guest, pass, settle } = house();
		const a = first();
		const g = await guest();
		a.running = false;
		a.offline = true;
		hub.say('first', { t: 'bye' });
		await pass(1);
		expect(g.island.shared()).toBe(false);
		expect(g.world.players.get('p1')).toMatchObject({ away: true });
		const { time } = g.world;
		await pass(1);
		expect(g.world.time).toBeGreaterThan(time); // by its own clock

		[a.running, a.offline] = [true, false];
		a.connect('owner');
		await pass(1);
		expect([...a.world.players.keys()]).toEqual(['p1']); // no guest left asleep there
		for (let n = 1; n < 100 && !g.island.shared(); n++) {
			hub.say('guest', { t: 'knock', face: { look: 4, color: 5 } });
			hub.say('first', { t: 'letIn', n, yes: true });
			await pass(0.1);
		}
		await settle();
		expect([...a.world.players.keys()]).toEqual(['p1', 'p2']);
	});
});

describe('two in one car', () => {
	const seats = (p: { world: World }) =>
		[...p.world.players].map(([id, { seat }]) => [id, seat && (seat.wheel ? 'drives' : 'beside')]);

	/** All of the island but the keys that are down: at the same tick, one page may have heard the next order already. */
	const still = (world: World) => {
		const steer = { x: 0, z: 0, jump: false };
		const players = [...world.players].map(([id, p]) => [id, { ...p, steer }] as const);
		return hashWhole({ ...world, players: new Map(players) });
	};

	/** The child drives, and the other one sits beside. */
	async function drive(who: 'second' | 'guest' = 'second') {
		const h = house();
		const a = h.first();
		const b = await h[who]();
		const [x, , z] = cellOf(playerOf(a.world, 'p1').pos);
		const at = findSite(a.world, 'puddle', [x, 3, z])!;
		const put = a.give({ t: 'placeObject', def: 'car', at, rot: 0, size: 'M', colors: [] });
		await h.pass(1);
		expect(put.is).toMatchObject({ ok: true });
		const car = [...a.world.objects.values()].filter((o) => o.defId === 'car').at(-1)!.id;
		for (const p of [a, b]) {
			const { at } = a.world.objects.get(car)!;
			p.give({ t: 'walkTo', at: [at[0] + (p === a ? -1 : 1), at[1], at[2]] });
		}
		await h.pass(6);
		a.give({ t: 'tapObject', id: car });
		await h.pass(0.5);
		b.give(who === 'guest' ? { t: 'sit', id: car } : { t: 'tapObject', id: car });
		await h.pass(0.5);
		const whole = () => [a, b].flatMap((p) => p.hears).filter((t) => t === 'whole').length;
		return { ...h, a, b, car, whole, before: whole() };
	}

	it('both pages see both in it while it drives, at every tick', async () => {
		const { a, b, car, pass, settle, whole, before } = await drive();
		const both = [
			['p1', 'drives'],
			['p2', 'beside']
		];
		expect([a, b].map(seats)).toEqual([both, both]);
		const seen = [a, b].map(() => new Map<number, ReturnType<typeof hashWhole>>());
		const way = new Set<string>();
		const look = () => {
			for (const [i, { world }] of [a, b].entries()) seen[i].set(world.time, still(world));
			way.add(String(a.world.objects.get(car)!.at));
		};
		for (let i = 0; i < 16; i++) {
			const [x, z] = [
				[1, 0],
				[0, 1],
				[-1, 0],
				[0, -1]
			][i % 4];
			a.give({ t: 'steer', x, z, jump: false });
			b.give({ t: 'steer', x: -x, z, jump: false }); // does nothing
			await pass(1, look);
		}
		const same = [...seen[0]].filter(([t]) => seen[1].has(t));
		expect(same.length).toBeGreaterThan(100);
		for (const [t, hash] of same) expect(seen[1].get(t)).toBe(hash);
		expect(way.size).toBeGreaterThan(10); // it did go somewhere
		expect([a, b].map(seats)).toEqual([both, both]);
		await settle();
		expect(whole()).toBe(before); // nothing had to be put right
	}, 20_000);

	it('a driver who leaves the game neither takes the other along nor leaves them stuck', async () => {
		const { hub, a, b, car, pass } = await drive();
		a.give({ t: 'steer', x: 0, z: 1, jump: false });
		await pass(1);
		a.running = false;
		a.offline = true;
		hub.say('first', { t: 'bye' });
		await pass(2);
		const { pos } = playerOf(b.world, 'p2');
		await pass(2);
		expect(playerOf(b.world, 'p2').pos).toEqual(pos);
		expect(seats(b)).toEqual([
			['p1', null],
			['p2', 'beside']
		]);
		b.give({ t: 'tapObject', id: car }); // it takes the wheel
		await pass(0.5);
		expect(seats(b)[1]).toEqual(['p2', 'drives']);
		b.give({ t: 'getOut' });
		await pass(0.5);
		expect(b.world.trips).toEqual([]);
		const from = playerOf(b.world, 'p2').pos;
		b.give({ t: 'walkTo', at: near(b.world, 'p2', 3, 3) });
		await pass(2);
		expect(playerOf(b.world, 'p2').pos).not.toEqual(from);
	});

	it('a driver whose computer falls silent stops the car, and one who comes back drives on', async () => {
		const { a, b, pass, settle } = await drive();
		a.give({ t: 'steer', x: 0, z: 1, jump: false });
		await pass(0.5);
		a.running = false;
		await pass(2);
		const { pos } = playerOf(b.world, 'p2');
		await pass(1);
		expect(playerOf(b.world, 'p2').pos).toEqual(pos);
		b.give({ t: 'steer', x: 1, z: 0, jump: false }); // the keys get out
		await pass(1);
		b.give({ t: 'steer', x: 0, z: 0, jump: false });
		await pass(1);
		expect(seats(b)).toEqual([
			['p1', 'drives'],
			['p2', null]
		]);
		a.running = true;
		await pass(2);
		await settle();
	});

	it('the driver’s race leaves the other one in a car that waits', async () => {
		const { a, b, pass, settle } = await drive();
		a.give({ t: 'startRace', kind: 'tower', level: 0 });
		await pass(2);
		expect(playerOf(b.world, 'p1').away).toBe(true);
		b.give({ t: 'getOut' });
		await pass(1);
		a.give({ t: 'leaveRace' });
		await pass(3);
		await settle();
		expect(seats(a)).toEqual([
			['p1', 'drives'],
			['p2', null]
		]);
	});

	it('a guest sits beside and gets out, and never drives', async () => {
		const { a, b, car, pass, settle } = await drive('guest');
		expect(seats(a)).toEqual([
			['p1', 'drives'],
			['p2', 'beside']
		]);
		a.give({ t: 'getOut' });
		await pass(0.5);
		b.give({ t: 'tapObject', id: car }); // the server does not take it
		await pass(0.5);
		expect(seats(a)[1]).toEqual(['p2', 'beside']);
		b.give({ t: 'getOut' });
		await pass(0.5);
		b.give({ t: 'sit', id: car });
		await pass(0.5);
		expect(a.world.trips).toEqual([]);
		await settle();
	});
});

describe('"Loe ja leia" on a shared island', () => {
	it('is only on the two pages, the island waits, and then goes on the same for both', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		await pass(1);
		for (const p of [a, b]) p.give({ t: 'startFind' });
		b.give({ t: 'findThings', defs: ['car', 'lamp', 'bed'] });
		await pass(1);
		const { time } = a.world;
		const at = [...playerOf(b.world, 'p2').pos];
		await pass(3, () => b.give({ t: 'steer', x: 1, z: 0, jump: false }));
		expect(a.world.time).toBe(time);
		expect(playerOf(b.world, 'p2').pos).not.toEqual(at);
		expect([a, b].map((p) => p.world.objects.has('find-0'))).toEqual([false, true]);
		for (const p of [a, b]) p.give({ t: 'leaveFind' });
		await pass(2);
		await settle();
		expect(a.world.time).toBeGreaterThan(time);
		b.give({ t: 'placeBlock', at: near(b.world, 'p2', 2, 0), block: 5 });
		await settle();
		expect([a, b].map((p) => built(p.world))).toEqual([1, 1]);
		expect(b.hears.filter((t) => t === 'whole')).toHaveLength(1); // nothing had to be put right
	});
});

describe('when a computer is silent', () => {
	it('its avatar stands still and yawns, and nobody waits', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		b.running = false; // for a second its page does nothing
		const before = a.world.time;
		await pass(1);
		expect(a.world.time - before).toBeGreaterThan(15);
		expect(playerOf(a.world, 'p2').away).toBe(true);
		b.running = true;
		await pass(1);
		expect(playerOf(a.world, 'p2').away).toBe(false);
		await settle();
	});

	it('one who was cut off while it walked stands still when it is back', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		a.give({ t: 'steer', x: 1, z: 0, jump: false });
		await pass(0.5);
		a.offline = true;
		await pass(30);
		a.offline = false;
		a.connect('owner');
		await pass(1);
		const [x] = playerOf(b.world, 'p1').pos;
		await pass(2);
		expect(playerOf(b.world, 'p1').pos[0]).toBe(x);
		await settle();
	});

	it('it plays on alone, and what it has built is there when it is back', async () => {
		const { hub, first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		a.offline = true;
		await pass(5);
		const alone = near(a.world, 'p1', 3, 0);
		expect(a.give({ t: 'placeBlock', at: alone, block: 5 }).is).toMatchObject({ ok: true });
		b.give({ t: 'placeBlock', at: near(b.world, 'p2', 0, 4), block: 7 });
		await pass(30);
		expect([a.holds, b.holds, hub.holds('main', 'second')]).toEqual([true, true, true]);
		expect(b.world.players.get('p1')).toMatchObject({ away: true }); // the child's own avatar stays, asleep
		a.offline = false;
		a.connect('owner');
		expect(a.holds).toBe(false);
		await pass(2);
		await settle();
		expect(blockAt(b.world, ...alone)).toBe(5);
		expect(built(b.world)).toBe(2);
		expect(playerOf(b.world, 'p1').away).toBe(false);
	});

	it('the one who stays has the island to itself, by its own clock', async () => {
		const { hub, first, second, pass } = house();
		const a = first();
		const b = await second();
		a.running = false;
		a.offline = true;
		hub.say('first', { t: 'bye' });
		await pass(1);
		expect(b.holds).toBe(true);
		expect(b.island.shared()).toBe(false);
		const answer = b.give({ t: 'placeBlock', at: near(b.world, 'p2', 2, 2), block: 5 });
		expect(answer.is).toMatchObject({ ok: true }); // at once
		// And a third one gets it from there.
		const c = await second('third');
		expect(built(c.world)).toBe(1);
		expect([...c.world.players.keys()]).toEqual(['p1', 'p2']);
		expect(c.me).toBe('p1'); // nobody else is the child just now
	});

	it('a pause of the server sends both back to the one who saves the island', async () => {
		const { hub, first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		const { turn } = hub;
		hub.turn = () => {};
		await pass(5);
		expect([a.island.shared(), b.island.shared()]).toEqual([false, false]);
		a.give({ t: 'placeBlock', at: near(a.world, 'p1', 3, 0), block: 5 });
		b.give({ t: 'placeBlock', at: near(b.world, 'p2', 0, 5), block: 7 });
		hub.turn = turn;
		await pass(3);
		expect([a.island.shared(), b.island.shared()]).toEqual([true, true]);
		await settle();
		expect(built(a.world)).toBe(2);
	});

	it('football: one ball, in the same place at the same tick, and the island is as it was', async () => {
		const { first, second, guest, pass, settle } = house();
		const a = first();
		const b = await second();
		const g = await guest();
		const all = [a, b, g];
		const was = a.world.blocks.slice();
		expect(g.give({ t: 'startMatch' }).is).toBeUndefined(); // the server does not take it from a guest
		b.give({ t: 'startMatch' });
		await pass(5);
		const seen = all.map(() => new Map<number, string>());
		const whole = () => all.flatMap((p) => p.hears).filter((t) => t === 'whole').length;
		const before = whole();
		let refused: Result | undefined;
		for (let i = 0; i < 400 && a.world.match; i++) {
			if (i === 10) refused = a.give({ t: 'startRace', kind: 'tower', level: 0 }).is;
			for (const [k, p] of all.entries()) if (i % (8 + k) === 0) p.give({ t: 'kick' });
			await pass(0.5, () => {
				for (const [k, { world }] of all.entries())
					if (world.match) seen[k].set(world.match.time, JSON.stringify(world.match.ball));
			});
		}
		expect(refused).toEqual({ ok: false, reason: 'playing' });
		await settle();
		for (const p of all) expect(p.world.match).toBeNull();
		for (const [t, ball] of seen[0])
			for (const other of seen.slice(1)) expect(other.get(t) ?? ball).toBe(ball);
		expect(seen[0].size).toBeGreaterThan(300);
		expect(whole()).toBe(before); // nobody had to get the island again
		for (const p of all) expect(p.world.blocks).toEqual(was);
	});

	it('tag: all agree on who is caught at every tick, and a guest plays along', async () => {
		const { first, second, guest, pass, settle } = house();
		const a = first();
		const b = await second();
		const g = await guest();
		const all = [a, b, g];
		const was = a.world.blocks.slice();
		b.give({ t: 'startTag', pace: 2.9 });
		await pass(5);
		const seen = all.map(() => new Map<number, string>());
		const whole = () => all.flatMap((p) => p.hears).filter((t) => t === 'whole').length;
		const before = whole();
		for (let i = 0; i < 260 && a.world.tag; i++) {
			for (const [k, p] of all.entries()) if (i % (4 + k) === 0) p.give({ t: 'chase' });
			await pass(0.5, () => {
				for (const [k, { world }] of all.entries())
					if (world.tag)
						seen[k].set(
							world.tag.time,
							JSON.stringify([
								world.tag.mates.map((m) => [m.id, m.jam, m.rest]), // an order may be in between
								[...world.robots, ...world.players.values()].map((one) => one.pos)
							])
						);
			});
		}
		await settle();
		for (const p of all) expect(p.world.tag).toBeNull();
		for (const [t, mates] of seen[0])
			for (const other of seen.slice(1)) expect(other.get(t) ?? mates).toBe(mates);
		expect([...seen[0].values()].at(-1)).toContain('["p3",true');
		expect(seen[0].size).toBeGreaterThan(100);
		expect(whole()).toBe(before); // nobody had to get the island again
		for (const p of all) expect(p.world.blocks).toEqual(was);
	});

	it('the second island: everybody sails there, a guest finds something, and all agree', async () => {
		const { first, second, guest, pass, settle } = house();
		const a = first();
		const b = await second();
		const g = await guest();
		const all = [a, b, g];
		const was = a.world.blocks.slice();
		const refused = g.give({ t: 'startVoyage' });
		await pass(1);
		expect(refused.is?.ok).not.toBe(true);
		expect(a.world.voyage).toBeNull();
		b.give({ t: 'startVoyage' });
		await pass(9);
		for (const p of all) expect(p.world.voyage?.step).toBe('here');
		const before = all.flatMap((p) => p.hears).filter((t) => t === 'whole').length;
		g.give({ t: 'walkTo', at: SECRETS.bridge });
		a.give({ t: 'walkTo', at: SECRETS.tree });
		await pass(16);
		await settle();
		for (const p of all) {
			expect(p.world.voyage?.found.toSorted()).toEqual(['bridge', 'tree']);
			expect(p.world.album.friends).toEqual(['owl']);
			expect(hashWhole(p.world)).toBe(hashWhole(a.world));
		}
		b.give({ t: 'leaveVoyage' });
		await pass(6);
		await settle();
		for (const p of all) {
			expect(p.world.voyage).toBeNull();
			expect(p.world.blocks).toEqual(was);
			expect(hashWhole(p.world)).toBe(hashWhole(a.world));
		}
		expect(all.flatMap((p) => p.hears).filter((t) => t === 'whole').length).toBe(before); // nobody had to get the island again
	});

	it('two build on the second island, a guest only goes sledging, and it is there the next time', async () => {
		const { first, second, guest, pass, settle } = house();
		const a = first();
		const b = await second();
		const g = await guest();
		const all = [a, b, g];
		a.give({ t: 'startVoyage' });
		await pass(9);
		const red = buildingBlock(0, 0);
		a.give({ t: 'placeBlock', at: [22, 3, 44], block: red });
		b.give({ t: 'placeBlock', at: [22, 3, 46], block: red });
		const no = g.give({ t: 'placeBlock', at: [22, 3, 48], block: red });
		const shut = b.give({ t: 'placeBlock', at: SECRETS.tree, block: red });
		g.give({ t: 'sled' });
		await pass(18);
		expect(no.is?.ok).not.toBe(true);
		expect(shut.is).toEqual({ ok: false, reason: 'kept' });
		expect(b.world.players.get(g.me)!.ride?.kind).toBe('sled');
		await pass(8);
		await settle();
		for (const p of all) expect(hashWhole(p.world)).toBe(hashWhole(a.world));
		a.give({ t: 'leaveVoyage' });
		await pass(6);
		b.give({ t: 'startVoyage' });
		await pass(9);
		await settle();
		for (const p of all) {
			expect([44, 46, 48].map((z) => blockAt(p.world, 22, 3, z))).toEqual([red, red, 0]);
			expect(hashWhole(p.world)).toBe(hashWhole(a.world));
		}
	});

	it('what was built on the second island while the server was away is not built at home', async () => {
		const { first, second, pass, settle } = house();
		const a = first();
		const b = await second();
		a.give({ t: 'startVoyage' });
		await pass(9);
		const was = toSave(a.world, '').blocks;
		b.offline = true;
		await pass(5); // it goes on by itself
		const red = buildingBlock(0, 0);
		const at: Vec3 = [22, 3, 46];
		b.give({ t: 'placeBlock', at, block: red });
		expect(blockAt(b.world, ...at)).toBe(red);
		a.give({ t: 'leaveVoyage' }); // the others sail home meanwhile
		await pass(6);
		b.offline = false;
		b.connect('joined');
		await pass(3);
		await settle();
		expect(b.world.voyage).toBeNull();
		expect(toSave(b.world, '').blocks).toBe(was);
		expect(hashWhole(b.world)).toBe(hashWhole(a.world));
	});
});
