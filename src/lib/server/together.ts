import { P1 } from '#lib/shared/save.ts';
import { createDuel, type Duel } from '#lib/shared/hands.ts';
import type { Hear, Runner, Say } from '#lib/shared/together.ts';
import { createDoor, newCaller, type Caller } from './door.ts';
import { createRound, type Round } from './find.ts';
import { createTurns, newSharer, type Sharer } from './turns.ts';

// The pages that have the game open right now, in memory. Three jobs:
// 1. An island has one page that saves it, its owner. The family's other pages join it, and play on the same island (turns.ts).
//    When the owner goes, one that has joined gets the island at once: it has all of it. A save from the old one is refused
//    from then on (`holds`): it may have been asleep.
// 2. A guest's page is a visitor: it looks at the island as it was saved, and races. The child may let it in, to play along (door.ts).
// 3. A race between two pages: it passes on where each one runs, and says who was first. Or "Loe ja leia" (find.ts), or rock, paper,
//    scissors (shared/hands.ts).

// With a sweep every 5 seconds, an island is free at most 30 seconds after the last word of the one who had it.
const SILENT = 24_000; // ms without a word: the page has crashed or lost its connection
const EMPTY = 24_000; // ms until a page that has not got the world gets an island that was left. A reload is much faster
const MOST = 20; // pages at once

interface Page extends Sharer, Caller {
	was?: 'owner' | 'joined'; // what it was before its connection broke, as the player `me`
	close: () => void;
}
type Joining = Pick<Page, 'id' | 'world' | 'guest' | 'was' | 'tell' | 'close'> & { me?: string };
interface Island {
	id: string; // the page that saves it. '': not known
	left: number;
	shared: Set<string>; // the pages before it that played on it with others: nothing of theirs is lost
	guests: Set<string>; // the guests' pages that have been let in: when their connection breaks, they need not ask again
}
type Invite = Extract<Say, { t: 'invite' }> & { from: Page };
const newIsland = (id: string, left = 0): Island => ({
	id,
	left,
	shared: new Set(),
	guests: new Set()
});
interface Match {
	pages: [Page, Page];
	// One of these:
	goals?: [number, number]; // of a race
	round?: Round; // of "Loe ja leia"
	duel?: Duel; // of rock, paper, scissors
}

export function createHub(now: () => number = Date.now) {
	const pages = new Map<string, Page>();
	const islands = new Map<string, Island>();
	const family = (world: string) =>
		[...pages.values()].filter((p) => p.world === world && !p.guest);
	const ownerOf = (world: string) => pages.get(islands.get(world)?.id ?? '');
	const door = createDoor(pages, now);
	const turns = createTurns(door.sharers, ownerOf, now);
	let invite: Invite | null = null;
	const matches = new Set<Match>();

	const others = (page: Page) => [...pages.values()].filter((p) => p !== page);
	const matchOf = (page: Page) => [...matches].find((m) => m.pages.includes(page));
	const count = () => {
		for (const p of pages.values()) p.tell({ t: 'others', count: pages.size - 1 });
		door.news();
	};
	/** The page has the island, by itself. */
	function own(page: Page) {
		if (!page.was) {
			// It starts from the save, as the first player. Who was that before starts again too.
			page.me = P1;
			for (const p of family(page.world)) if (p !== page && p.me === P1) p.tell({ t: 'reload' });
		}
		islands.set(page.world, newIsland(page.id));
		page.live = true;
		page.tell({ t: 'role', role: 'owner', me: page.me });
		turns.settle(page.world); // somebody may wait for it, after a restart of the server
	}
	const takenOn = (world: string) => new Set(door.sharers(world).map((p) => p.me));
	/** The player `me`, or the first one that nobody plays. A guest is never the child whose island it is. */
	function free(world: string, guest: boolean, me?: string) {
		const taken = takenOn(world);
		if (guest) taken.add(P1);
		if (me && !taken.has(me)) return me;
		for (let i = 1; ; i++) if (!taken.has(`p${i}`)) return `p${i}`;
	}

	/** The guest plays on the island from now on. It asks for the world by itself. */
	function letIn(page: Page) {
		page.me = free(page.world, true, page.me);
		page.playing = true;
		islands.get(page.world)?.guests.add(page.id);
		page.tell({ t: 'role', role: 'playing', me: page.me });
	}
	/** Back to looking. The turns have to be told after it. */
	function sendBack(page: Page) {
		Object.assign(page, newSharer(), { playing: false });
		islands.get(page.world)?.guests.delete(page.id);
		page.tell({ t: 'role', role: 'visitor', me: page.me });
	}
	const guestsOn = (world: string) => door.sharers(world).filter((p) => p.guest);

	/** The page takes back its invitation, says no to one, or leaves its race. */
	function leave(page: Page) {
		const match = matchOf(page);
		if (match) {
			matches.delete(match);
			match.pages.find((p) => p !== page)!.tell({ t: 'left' });
		} else if (invite) {
			const { from } = invite;
			invite = null;
			if (from !== page) from.tell({ t: 'left' });
			for (const p of others(from)) p.tell({ t: 'uninvited' });
		}
	}

	/** "Loe ja leia": the one who asked reads first. */
	function find(pages: [Page, Page], [one, two]: [Runner, Runner]) {
		const [a, b] = pages;
		const round = createRound([
			{ reads: one.reads, tell: a.tell },
			{ reads: two.reads, tell: b.tell }
		]);
		if (!round) return pages.forEach((p) => p.tell({ t: 'fewLetters' }));
		matches.add({ pages, round });
		a.tell({ t: 'find', friend: two });
		b.tell({ t: 'find', friend: one });
		round.next();
	}

	/** Rock, paper, scissors. */
	function hands(pages: [Page, Page], [one, two]: [Runner, Runner]) {
		const [a, b] = pages;
		matches.add({ pages, duel: createDuel([a.tell, b.tell]) });
		a.tell({ t: 'hands', friend: two });
		b.tell({ t: 'hands', friend: one });
	}

	function gone(page: Page, left = now()) {
		if (pages.get(page.id) !== page) return; // it has come back since
		if (matchOf(page) || invite?.from === page) leave(page);
		pages.delete(page.id);
		const island = islands.get(page.world);
		if (island?.id === page.id) {
			const heir = family(page.world).find((p) => p.live);
			if (heir) {
				island.id = heir.id;
				island.shared.add(page.id);
				heir.tell({ t: 'hold' });
			} else island.left = left;
		}
		// Without the family nobody plays there.
		if (!family(page.world).some((p) => p.live)) guestsOn(page.world).forEach(sendBack);
		if (!page.guest || page.playing) turns.left(page);
		page.close();
		count();
	}

	return {
		/** A page opens its connection, or opens it again. Returns what to call when it closes, or null when there are too many. */
		join(from: Joining): (() => void) | null {
			const before = pages.get(from.id);
			if (before) gone(before);
			if (pages.size >= MOST) return null;
			const { world, was, guest } = from;
			const taken = takenOn(world).has(from.me ?? '');
			const me = free(world, guest, from.me);
			const page: Page = { ...from, ...newSharer(), ...newCaller(), me, heard: now() };
			pages.set(page.id, page);
			const island = islands.get(world);
			const same = !island?.id || island.id === page.id;
			const owner = ownerOf(world);
			if (guest && island?.guests.has(page.id) && door.room(world)) letIn(page);
			else if (guest) page.tell({ t: 'role', role: 'visitor', me });
			else if (owner && owner !== page) {
				// A page that was here before brings its own world. That fits only when it is still the same player on an
				// island that it has shared. Otherwise it starts again, and what it has not saved is kept as a copy.
				const fits = was === 'joined' || (was === 'owner' && island!.shared.has(page.id));
				if (was && (taken || !fits)) page.tell({ t: 'reload' });
				else page.tell({ t: 'role', role: 'joined', me });
			} else if (was === 'joined') {
				// The one who had it may be on its way back too, after a restart of the server: `sweep` decides.
				if (!island) islands.set(world, newIsland('', now()));
				page.tell({ t: 'role', role: 'joined', me });
			} else if (was === 'owner' && (!same || taken)) {
				// Somebody has had it in between, or plays its player. What this page still tries to save is refused.
				page.tell({ t: 'reload' });
			} else own(page);
			if (invite) page.tell({ t: 'invited', kind: invite.kind, runner: invite.runner });
			count();
			return () => gone(page);
		},
		/** False: this page is not connected. */
		say(id: string, msg: Say): boolean {
			const page = pages.get(id);
			if (!page) return false;
			page.heard = now();
			if (msg.t === 'bye') gone(page);
			if (page.guest && msg.t === 'knock' && !matchOf(page)) {
				if (invite?.from === page) leave(page);
				door.knock(page, msg.face);
				door.news();
			}
			if (!page.guest && msg.t === 'letIn') {
				const guest = door.answer(page.world, msg.n, msg.yes);
				if (guest) letIn(guest);
				door.news();
			}
			if (!page.guest || page.playing) {
				if (msg.t === 'here') turns.here(page, msg);
				if (msg.t === 'enter') turns.enter(page, msg);
				if (msg.t === 'whole') turns.whole(page, msg);
			}
			if (msg.t === 'leave') leave(page);
			if (msg.t === 'invite' && !matchOf(page)) {
				if (!invite || invite.from === page) {
					invite = { ...msg, from: page };
					for (const p of others(page))
						if (!matchOf(p)) p.tell({ t: 'invited', kind: msg.kind, runner: msg.runner });
				} else {
					const { from, kind, road, runner } = invite;
					invite = null;
					for (const p of others(from)) if (p !== page) p.tell({ t: 'uninvited' });
					if (kind === 'find') return (find([from, page], [runner, msg.runner]), true);
					if (kind === 'hands') return (hands([from, page], [runner, msg.runner]), true);
					matches.add({ pages: [from, page], goals: [runner.goal, msg.runner.goal] });
					from.tell({ t: 'start', kind, road, me: runner, friend: msg.runner });
					page.tell({ t: 'start', kind, road, me: msg.runner, friend: runner });
				}
			}
			const match = matchOf(page);
			if (msg.t === 'tap' && match?.round?.tap(match.pages.indexOf(page), msg.n, msg.def))
				matches.delete(match);
			if (msg.t === 'hand' && match?.duel?.choose(match.pages.indexOf(page), msg.n, msg.hand))
				matches.delete(match);
			if (msg.t === 'at' && match?.goals) {
				const me = match.pages.indexOf(page);
				const other = match.pages[1 - me];
				other.tell(msg);
				if (msg.done >= match.goals[me]) {
					matches.delete(match);
					page.tell({ t: 'won', lane: 0 });
					other.tell({ t: 'won', lane: 1 });
				}
			}
			return true;
		},
		/** May this page save the island? Not when another one has got it since. */
		holds(world: string, id: string): boolean {
			const island = islands.get(world);
			return !island?.id || island.id === id;
		},
		/** Has the page that saves the island now got everything that this one had built? */
		knows: (world: string, id: string) => islands.get(world)?.shared.has(id) ?? false,
		/** The saved island is another one now (the parent took an old copy): who has it open starts again with that. */
		replaced(world: string) {
			islands.set(world, newIsland('parent', now()));
			for (const p of family(world)) p.tell({ t: 'reload' });
		},
		/** The parent's switch: may the child let guests in? Off: who is in goes back to looking. */
		guests(allowed: boolean) {
			door.allow(allowed);
			if (!allowed)
				for (const p of [...pages.values()].filter((p) => p.playing)) {
					sendBack(p);
					turns.left(p);
				}
			door.news();
		},
		/** Every few seconds: silent pages go, and who waits for the world of one that does not come back starts from the save. */
		sweep() {
			for (const p of [...pages.values()]) if (now() - p.heard > SILENT) gone(p, p.heard);
			for (const [world, { left }] of islands)
				if (!ownerOf(world) && now() - left > EMPTY)
					for (const p of family(world)) p.tell({ t: 'reload' });
			door.news();
		},
		/** Ten times a second: the ticks of the islands that more than one page plays on. */
		turn: turns.run
	};
}

export const hub = createHub();
setInterval(() => hub.sweep(), 5000).unref();
setInterval(() => hub.turn(), 100).unref();
