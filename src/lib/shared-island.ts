import { createAhead } from '#lib/ahead.ts';
import { STOP, createAsks } from '#lib/asks.ts';
import { me, myMate, myPlayer, playAs, showAhead, type Done } from '#lib/me.ts';
import type { Order, Turn } from '#lib/shared/orders.ts';
import type { Say, ToIsland } from '#lib/shared/together.ts';
import { aside } from '#lib/sim/aside.ts';
import { apply, type Command } from '#lib/sim/commands.ts';
import { mateOf, playerOf } from '#lib/sim/players.ts';
import { part } from '#lib/sim/company.ts';
import { TICK_SECONDS, step, tick } from '#lib/sim/tick.ts';
import { become, hashWhole, readWhole, toWhole, type Whole } from '#lib/sim/whole.ts';
import type { Player, World } from '#lib/sim/world.ts';

// One island on more than one computer. Each page runs the whole simulation, and the server (server/turns.ts) says in which
// order the players' commands come and which ticks to run, so every page has the same island. Alone on its island, a page
// runs by its own clock and asks nobody. The same goes for a page that has lost the server: it plays on, and gets the island as it is
// now when the server is back, and what the child has built meanwhile is built there again.
// A race, or "Loe ja leia", is only on the page of the one who plays (sim/aside.ts). The turns wait, and are caught up with afterwards.

const LOST = 3; // seconds without a turn: the server is away
const BUFFER = 2; // ticks: further behind than this, a page hurries
const HURRY = 40; // ticks at most in one frame
const FAR = 100; // ticks: what was said and heard this long ago is not told any more
const CHECK = 100; // ticks from one hash of the world to the next: 5 seconds
const AGAIN = 50; // beats until the world is asked for again
const RECENT = 3000; // turns: five minutes

const PRIVATE = new Set<Command['t']>([
	...(['startRace', 'friendAt', 'raceWon', 'leaveRace'] as const),
	...(['startFind', 'findThings', 'findTap', 'leaveFind'] as const),
	'bedtime'
]);
/** Built while the server is away, and built again on the island as it is then. (An object's id may be another one's there.) */
const BUILDS = new Set<Command['t']>(['placeBlock', 'removeBlock', 'placeObject', 'dropLetter']);
const LOUD = new Set(['robotSays', 'shrug', 'objectTapped', 'buildRow']);

const copy = (t: Turn | 'alone') => (t === 'alone' ? t : { ...t, orders: [...t.orders] });

export type SharedIsland = ReturnType<typeof createSharedIsland>;

/** `say` tells the server something, and is true when it has arrived. */
export function createSharedIsland(world: World, say: (msg: Say) => Promise<boolean>) {
	let mode: 'alone' | 'shared' | 'lost' = 'alone';
	let queue: (Turn | 'alone')[] = []; // what the server has named and this page has not run yet
	let recent: (Turn | 'alone')[] = []; // and all it has named lately: a world that comes is a little older
	let named = 0; // the last tick it has named
	let acc = 0; // ticks that are due by this page's own clock
	let quiet = 0; // seconds since the last turn
	let asked = 0; // beats since the whole world was asked for. 0: it was not
	let asking: Say = { t: 'enter' };
	let arrived: { at: number; whole: Whole; turns: Turn[] } | null = null;
	let entered: (() => void) | null = null;

	let again: { cmd: Command; there: boolean }[] = []; // built while the server was away, at home or on the second island
	const was = new Map<string, Player>(); // this page's players on the shared island, during a race
	const ahead = createAhead(world);
	const asks = createAsks(
		say,
		() => mode === 'shared',
		() => Boolean(aside(world))
	);

	const mine = (cmd: Command, done: Done, mate?: true) =>
		done(apply(world, cmd, undefined, mate ? mateOf(me) : me));

	/** From now on by this page's own clock. What was on its way is carried out here. */
	function leave(to: 'alone' | 'lost') {
		mode = to;
		queue = [];
		again = [];
		arrived = null;
		asked = 0;
		ahead.forget();
		for (const { cmd, done, mate } of asks.drop()) give(cmd, done, mate);
	}

	/** Nobody else is here now: the server has told this page to play by itself. */
	function alone() {
		if (mode === 'alone') return;
		leave('alone');
		for (const id of [...world.players.keys()]) if (id !== me && id !== mateOf(me)) part(world, id);
	}

	/** The child has let this guest in, as the player `id`. Until the island comes, it is that player on its own. */
	function letIn(id: string) {
		if (id !== me) {
			if (world.find) race({ t: 'leaveFind' }, () => {});
			if (world.race) race({ t: 'leaveRace' }, () => {});
			const p = myPlayer(world);
			world.players.delete(me);
			world.players.set(id, p);
			playAs(id);
		}
		enter(myPlayer(world).avatar);
	}

	/** Asks for the whole world. This page plays on by itself until it comes. */
	function enter({ look, color }: { look?: number; color?: number }) {
		if (mode !== 'lost') leave('lost');
		asking = { t: 'enter', look, color };
		ask();
	}
	function ask() {
		asked = 1;
		recent = [];
		arrived = null;
		void say(asking);
	}

	/** Goes on from the whole world that has come, once this player is on it, or about to join. */
	function take() {
		if (!arrived || aside(world)) return;
		const { at, whole, turns } = arrived;
		const next = [...turns, ...recent.filter((t) => t === 'alone' || t.at > at)].map(copy);
		const joins = (t: Turn | 'alone') =>
			t !== 'alone' && t.orders.some((o) => o.by === me && o.cmd.t === 'join');
		if (!whole.players.some(([id]) => id === me) && !next.some(joins)) return;
		become(world, whole);
		[mode, queue, arrived] = ['shared', next, null];
		was.clear();
		[asked, quiet, acc] = [0, 0, 0];
		ahead.forget();
		asks.fresh();
		while (queue.length && !world.players.has(me)) run(1);
		for (const { cmd, there } of again.splice(0))
			if (there === (world.voyage !== null)) give(cmd, () => {});
		entered?.();
		entered = null;
	}

	function give(cmd: Command, done: Done, mate?: true) {
		if (PRIVATE.has(cmd.t)) return race(cmd, done);
		if (aside(world) || mode === 'alone') return mine(cmd, done, mate);
		if (mode === 'lost') {
			if (BUILDS.has(cmd.t)) again.push({ cmd, there: world.voyage !== null });
			return mine(cmd, done, mate);
		}
		const n = asks.add(cmd, done, mate);
		if (n && !mate && (cmd.t === 'steer' || cmd.t === 'walkTo')) ahead.give(n, cmd);
	}

	function race(cmd: Command, done: Done) {
		if (cmd.t === 'startRace' || cmd.t === 'startFind') {
			if (world.find) race({ t: 'leaveFind' }, () => {});
			if (world.race) race({ t: 'leaveRace' }, () => {}); // the last one is still on show
			if (mode === 'shared') {
				give(STOP, () => {}); // for the others they stand still
				was.set(me, { ...myPlayer(world) });
				const mate = myMate(world);
				if (mate) {
					give(STOP, () => {}, true);
					was.set(mateOf(me), { ...mate });
				}
			}
		}
		const before = aside(world);
		mine(cmd, done);
		if (before) raceOver();
		else if (!aside(world)) was.clear();
		void asks.tell();
	}

	/** Back on the shared island, where this page's players still are as they were. */
	function raceOver() {
		if (aside(world)) return;
		for (const [id, p] of was) Object.assign(playerOf(world, id), p);
		was.clear();
	}

	function obey({ by, n, cmd }: Order) {
		const result = apply(world, cmd, undefined, by);
		if (!n || (by !== me && by !== mateOf(me))) return;
		if (by === me) ahead.heard(n);
		asks.heard(n, result);
	}

	/** The turns that are due after `dt` seconds. */
	function goOn(dt: number) {
		acc = Math.min(acc + dt / TICK_SECONDS, BUFFER);
		const behind = queue.reduce((sum, t) => sum + (t === 'alone' ? 0 : t.ticks), 0);
		run(Math.max(Math.floor(acc), Math.min(behind - BUFFER, HURRY)), behind < FAR);
		if (behind >= FAR) world.events = world.events.filter((e) => !LOUD.has(e.t));
	}

	/** So many ticks, and the orders before each. */
	function run(due: number, check = false) {
		while (queue.length) {
			const [turn] = queue;
			if (turn === 'alone') return leave('alone');
			for (const order of turn.orders.splice(0)) obey(order);
			if (!turn.ticks) {
				queue.shift();
				continue;
			}
			if (due-- <= 0) break;
			tick(world);
			acc = Math.max(0, acc - 1);
			const at = turn.at - --turn.ticks;
			if (check && at % CHECK === 0) asks.check(at, hashWhole(world));
		}
	}

	return {
		give,
		/** Comes to an island that somebody plays on. Done when `world` is that island. */
		enter: (look?: number, color?: number) =>
			new Promise<void>((done) => {
				entered = done;
				enter({ look, color });
			}),
		/** Do others play here too? */
		shared: () => mode === 'shared',
		hear(msg: ToIsland) {
			if (msg.t === 'role') {
				if (msg.role === 'joined') enter(myPlayer(world).avatar);
				else if (msg.role === 'playing') letIn(msg.me);
				else alone();
			}
			if (msg.t === 'alone') {
				if (mode === 'lost' && !arrived) leave('alone');
				if (mode !== 'alone') [queue, recent].forEach((l) => l.push('alone')); // after the turns before it
			}
			if (msg.t === 'give' && mode !== 'lost' && !arrived) {
				if (mode === 'alone') [mode, acc, named, recent] = ['shared', 0, msg.at, []];
				quiet = 0;
				[queue, recent] = [queue, recent].map((l) => l.filter((t) => t !== 'alone'));
				const turns = queue as Turn[];
				void say({ t: 'whole', to: msg.to, at: named, world: toWhole(world), turns });
				void asks.tell();
			}
			if (msg.t === 'turn' && mode !== 'alone') {
				const turn = { at: msg.at, ticks: msg.ticks, orders: msg.orders };
				quiet = 0;
				named = msg.at;
				if (mode === 'shared') queue.push(copy(turn));
				if (recent.push(turn) > RECENT) recent.shift();
				if (mode === 'lost' && !asked) enter(myPlayer(world).avatar); // it was away only for a while
				take();
			}
			if (msg.t === 'whole' && (asked || mode === 'shared')) {
				arrived = { at: msg.at, whole: readWhole(msg.world), turns: msg.turns };
				take();
			}
		},
		/** Five times a second. */
		beat() {
			if (asked && !arrived && ++asked > AGAIN) ask();
			void asks.tell();
		},
		/** Once a frame, in place of `step`. */
		frame(dt: number) {
			asks.pass(dt);
			ahead.pass(dt);
			if (aside(world)) {
				step(world, dt);
				quiet = 0; // when everybody is in a race, there are no turns
				raceOver();
				take();
			} else if (mode !== 'shared') step(world, dt);
			else {
				goOn(dt);
				quiet += Math.min(dt, 0.25); // a slow frame is not a silent server
				if (quiet > LOST) leave('lost');
			}
			showAhead(mode === 'shared' ? ahead.look() : null);
		}
	};
}
