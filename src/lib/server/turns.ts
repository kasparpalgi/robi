import type { Order, Turn } from '#lib/shared/orders.ts';
import type { Hear, Say } from '#lib/shared/together.ts';
import { mateOf } from '#lib/sim/players.ts';
import { guestDoes } from './door.ts';

// An island that more than one page plays on (doc/plan/10-together.md, row 2). The simulation runs on each page, not here:
// the server puts the players' commands in one order, and ten times a second names the ticks to run ("turns"). Every page does the
// same turns, so every page has the same island, and nobody waits for anybody else. One page alone on its island gets no turns.

const TICK = 50; // ms
const LAG = 20; // ticks at most in one turn, after a pause of the server
const SILENT = 500; // ms without a word: the avatar stands still and yawns

type Enter = Extract<Say, { t: 'enter' }>;
export type Here = Extract<Say, { t: 'here' }>;

/** What the turns need to know about a page. */
export interface Sharer {
	id: string;
	world: string;
	guest: boolean; // it only plays along (door.ts): it never gives the world to another page
	me: string; // the player it plays
	heard: number; // when it last said something
	tell: (msg: Hear) => void;
	live: boolean; // its world is the true one
	enter: Enter | null; // it waits for the whole world
	asked: Sharer | null; // from this page
	busy: boolean;
	away: boolean; // and the others have been told
	n: number; // its last command
	hash: Here['hash'];
}
export const newSharer = () => ({
	live: false,
	enter: null,
	asked: null,
	busy: false,
	away: false,
	n: 0,
	hash: undefined
});

interface Clock {
	at: number; // the last tick that has been named
	due: number; // ms not named yet
	seen: number;
	orders: Order[];
}

/** `pagesOf`: the pages that play on an island. `ownerOf`: the one of them that saves it, if it is there. */
export function createTurns<P extends Sharer>(
	pagesOf: (world: string) => P[],
	ownerOf: (world: string) => P | undefined,
	now: () => number
) {
	const clocks = new Map<string, Clock>();
	/** Who gets the turns: also a page that waits for the world, from the moment that somebody has been asked for it. */
	const playing = (world: string) => pagesOf(world).filter((p) => p.live || p.asked);

	/** Each page that waits gets the world from one that has it. */
	function settle(world: string) {
		const pages = pagesOf(world);
		const owner = ownerOf(world);
		const giver = owner?.live ? owner : (pages.find((p) => p.live && !p.guest) ?? owner);
		if (!giver) return;
		if (!giver.live) own(giver); // nobody is sure of the island, after a pause of the server: the one who saves it is right
		for (const p of pages) {
			if (!p.enter || p.asked) continue;
			let clock = clocks.get(world);
			if (!clock) {
				// By the real time, so a later clock never names a tick again.
				clock = { at: Math.floor(now() / TICK), due: 0, seen: now(), orders: [] };
				clocks.set(world, clock);
				giver.heard = now(); // alone it spoke only now and then
			}
			giver.tell({ t: 'give', to: p.me, at: clock.at });
			p.asked = giver;
			p.away = false;
			const { look, color } = p.enter;
			clock.orders.push({ by: p.me, cmd: { t: 'join', look, color } });
		}
	}

	/** The page plays by itself, with the world that it has. */
	function own(page: P) {
		Object.assign(page, { live: true, enter: null, asked: null });
		clocks.delete(page.world);
		page.tell({ t: 'alone' });
	}

	/** Names the next ticks of an island. */
	function turn(world: string, clock: Clock, last = false) {
		const pages = playing(world);
		const passed = now() - clock.seen;
		clock.seen = now();
		if (!last && pages.every((p) => p.busy)) return; // everybody is in a race: the island waits
		clock.due += passed;
		// Each turn has a tick of its own: a page knows by it which turns are later than the world it gets.
		const ticks = Math.min(LAG, Math.max(Math.floor(clock.due / TICK), last ? 1 : 0));
		if (!ticks) return;
		clock.due %= TICK;
		for (const p of pages) {
			const away = p.live && (p.busy || now() - p.heard > SILENT);
			if (away !== p.away) clock.orders.push({ by: p.me, cmd: { t: 'away', away } });
			p.away = away;
		}
		clock.at += ticks;
		const next: Turn = { at: clock.at, ticks, orders: clock.orders };
		clock.orders = [];
		for (const p of pages) p.tell({ t: 'turn', ...next });
	}

	/** A page whose world is not the same as that of the one who saves the island gets it again. */
	function compare(world: string) {
		const right = ownerOf(world)?.hash;
		if (!right) return;
		for (const p of pagesOf(world)) {
			if (!p.live || p.hash?.at !== right.at || p.hash.hash === right.hash) continue;
			Object.assign(p, { live: false, enter: { t: 'enter' }, asked: null });
		}
		settle(world);
	}

	return {
		settle,
		enter(page: P, msg: Enter) {
			Object.assign(page, { live: false, enter: msg, asked: null, hash: undefined });
			for (const p of pagesOf(page.world)) if (p.asked === page) p.asked = null; // it can't give the world now
			settle(page.world);
		},
		here(page: P, { busy = page.busy, asks = [], hash }: Here) {
			page.busy = busy;
			const clock = clocks.get(page.world);
			if (!clock || !(page.live || page.asked)) return;
			for (const { n, cmd, mate } of asks) {
				if (n <= page.n) continue; // it was sent again, but had arrived
				page.n = n;
				if (page.guest && (mate || !guestDoes(cmd))) continue;
				clock.orders.push({ by: mate ? mateOf(page.me) : page.me, n, cmd });
			}
			if (!hash || !page.live) return;
			page.hash = hash;
			compare(page.world);
		},
		/** A page has given its world to the player `to`. */
		whole(page: P, { to, at, world, turns }: Extract<Say, { t: 'whole' }>) {
			const p = pagesOf(page.world).find((p) => p.me === to);
			if (page.guest || !page.live || p?.asked !== page) return;
			Object.assign(p, { live: true, enter: null, asked: null, hash: undefined, heard: now() });
			p.tell({ t: 'whole', at, world, turns });
		},
		/** A page has gone, and is no longer among `pagesOf`. */
		left(page: P) {
			const { world } = page;
			const clock = clocks.get(world);
			if (!clock) return;
			const pages = pagesOf(world);
			for (const p of pages) if (p.asked === page) p.asked = null;
			clock.orders.push({ by: page.me, cmd: { t: 'part' } });
			settle(world);
			const still = playing(world);
			if (still.length > 1) return;
			if (still.length) turn(world, clock, true);
			if (still[0]?.live) own(still[0]);
			else clocks.delete(world);
		},
		/** Ten times a second. */
		run() {
			for (const [world, clock] of clocks) turn(world, clock);
		}
	};
}
