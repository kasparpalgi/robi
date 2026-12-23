import type { Hear, Say } from '#lib/shared/together.ts';

// The pages that have the game open right now, in memory. Two jobs:
// 1. An island has one page that may save it. Any other page on it is a visitor, who can race but not build,
//    so two computers never save over each other. When the first one has been gone for a while, a visitor gets it.
// 2. A race between two of them: it passes on where each one runs, and says who was first.

const SILENT = 25_000; // ms without a word: the page has crashed or lost its connection
const EMPTY = 30_000; // ms until a visitor gets an island that was left. A reload is much faster
const MOST = 20; // pages at once

interface Page {
	id: string;
	world: string;
	guest: boolean; // came with the link for guests: never more than a visitor
	visitor: boolean;
	heard: number;
	tell: (msg: Hear) => void;
	close: () => void;
}
type Invite = Extract<Say, { t: 'invite' }> & { from: Page };
interface Match {
	pages: [Page, Page];
	goals: [number, number];
}

export function createHub(now: () => number = Date.now) {
	const pages = new Map<string, Page>();
	const islands = new Map<string, { id: string; left: number }>(); // the page that saves each island
	let invite: Invite | null = null;
	const matches = new Set<Match>();

	const others = (page: Page) => [...pages.values()].filter((p) => p !== page);
	const matchOf = (page: Page) => [...matches].find((m) => m.pages.includes(page));
	const count = () => {
		for (const p of pages.values()) p.tell({ t: 'others', count: pages.size - 1 });
	};
	const role = (page: Page, visitor: boolean, same: boolean) => {
		page.visitor = visitor;
		if (!visitor) islands.set(page.world, { id: page.id, left: 0 });
		page.tell({ t: 'role', visitor, same });
	};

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

	function gone(page: Page) {
		if (pages.get(page.id) !== page) return; // it has come back since
		if (matchOf(page) || invite?.from === page) leave(page);
		pages.delete(page.id);
		const island = islands.get(page.world);
		if (island?.id === page.id) island.left = now();
		page.close();
		count();
	}

	return {
		/** A page opens its connection, or opens it again. Returns what to call when it closes, or null when there are too many. */
		join(from: Omit<Page, 'visitor' | 'heard'>): (() => void) | null {
			const before = pages.get(from.id);
			if (before) gone(before);
			if (pages.size >= MOST) return null;
			const page: Page = { ...from, visitor: true, heard: now() };
			pages.set(page.id, page);
			const island = islands.get(page.world);
			const taken = island && island.id !== page.id && pages.has(island.id);
			role(page, page.guest || Boolean(taken), !island || island.id === page.id);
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
			if (msg.t === 'leave') leave(page);
			if (msg.t === 'invite' && !matchOf(page)) {
				if (!invite || invite.from === page) {
					invite = { ...msg, from: page };
					for (const p of others(page))
						if (!matchOf(p)) p.tell({ t: 'invited', kind: msg.kind, runner: msg.runner });
				} else {
					const { from, kind, runner } = invite;
					invite = null;
					matches.add({ pages: [from, page], goals: [runner.goal, msg.runner.goal] });
					for (const p of others(from)) if (p !== page) p.tell({ t: 'uninvited' });
					from.tell({ t: 'start', kind, me: runner, friend: msg.runner });
					page.tell({ t: 'start', kind, me: msg.runner, friend: runner });
				}
			}
			const match = msg.t === 'at' && matchOf(page);
			if (match) {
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
		/** Every few seconds: silent pages go, and a visitor gets an island that was left. */
		sweep() {
			for (const p of [...pages.values()]) if (now() - p.heard > SILENT) gone(p);
			for (const p of pages.values()) {
				const island = islands.get(p.world);
				if (!p.visitor || p.guest || !island || pages.has(island.id)) continue;
				if (now() - island.left > EMPTY) role(p, false, false);
			}
		}
	};
}

export const hub = createHub();
setInterval(() => hub.sweep(), 5000).unref();
