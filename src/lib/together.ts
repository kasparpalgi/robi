import { P1 } from '#lib/shared/save.ts';
import type { Hear, Role, Say, ToIsland } from '#lib/shared/together.ts';

// The other computers that have the game open (server/together.ts). The first one on an island saves it, and the family's
// others play on it too (lib/shared-island.ts). A guest only looks and races. The page is connected only while it is on the
// screen: a tab in the background holds no island.

const HERE = 5000; // ms between two signs of life
const AGAIN = 2000; // ms until a broken connection is tried again
const LATE = 3000; // the game does not wait longer for the server
const LARGE = 20_000; // but a whole world may take this long

export interface Together {
	/** The random id of this page. The server takes a save only from the page that has the island. */
	id: string;
	role(): Role;
	/** The player that this page plays. */
	me: string;
	say(msg: Say): Promise<boolean>;
	/** Who hears about races and friends. What has come before is told at once. */
	listen(ear: (msg: Hear) => void): void;
	/** Who hears about the island. */
	onIsland(ear: (msg: ToIsland) => void): void;
	stop(): void;
}

const ISLAND = new Set<Hear['t']>(['role', 'hold', 'give', 'whole', 'turn', 'alone']);
const isIsland = (msg: Hear): msg is ToIsland => ISLAND.has(msg.t);

/** Keeps what is said until somebody listens. */
function createEar<T>() {
	let ear: ((msg: T) => void) | null = null;
	let early: T[] = [];
	return {
		tell: (msg: T) => void (ear ? ear(msg) : early.push(msg)),
		set(to: ((msg: T) => void) | null) {
			ear = to;
			for (const msg of early) to?.(msg);
			early = [];
		}
	};
}

/** `visit`: only as a visitor, like a guest. */
export async function joinTogether(world: string, visit = false): Promise<Together> {
	const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
		b.toString(16).padStart(2, '0')
	).join('');
	const url = `/api/together?${new URLSearchParams({ id, world, ...(visit && { visit: '' }) })}`;
	let source: EventSource | null = null;
	const race = createEar<Hear>();
	const island = createEar<ToIsland>();
	let known: () => void;
	const first = new Promise<void>((done) => (known = done));
	let role: Role | null = null; // not known yet
	let me = P1;
	let met = false; // the server has said it, and it is not only what this page takes for granted
	let stopped = false;

	function heard(msg: Hear) {
		if (msg.t === 'reload') return location.reload();
		if (msg.t === 'role') {
			if (role === null) ((me = msg.me), known());
			// The server was away as the game began, and somebody has this island.
			else if (!met && msg.role !== 'owner') return location.reload();
			else island.tell(msg);
			met = true;
			role = msg.role;
			return;
		}
		if (msg.t === 'hold') role = 'owner';
		if (isIsland(msg)) island.tell(msg);
		else race.tell(msg);
	}
	function open() {
		if (source || stopped) return;
		source = new EventSource(url + (role ? `&was=${role}&me=${me}` : ''));
		source.onmessage = (e) => heard(JSON.parse(e.data));
		source.onerror = () => {
			known(); // the server is away: play on, as before
			again();
		};
	}
	/** The browser's own reconnecting gives up at the first error page, and does not say what this page was. */
	function again() {
		source?.close();
		source = null;
		race.tell({ t: 'left' });
		setTimeout(seen, AGAIN);
	}
	const bye = () => navigator.sendBeacon(url, JSON.stringify({ t: 'bye' } satisfies Say));
	function close() {
		if (!source) return;
		source.close();
		source = null;
		bye();
		race.tell({ t: 'left' });
	}
	const seen = () => (document.visibilityState === 'hidden' ? close() : open());

	/** The status of the answer, or 0 when there is none. */
	async function post(msg: Say): Promise<number> {
		try {
			const res = await fetch(url, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(msg),
				signal: AbortSignal.timeout(msg.t === 'whole' ? LARGE : LATE)
			});
			return res.status;
		} catch {
			return 0;
		}
	}
	async function say(msg: Say): Promise<boolean> {
		const asked = source;
		const status = await post(msg);
		// 410: the server has let go of this page, which was asleep. The connection may still look open.
		if (status === 410 && asked && source === asked) again();
		return status === 204;
	}

	open();
	document.addEventListener('visibilitychange', seen);
	addEventListener('pagehide', close);
	const timer = setInterval(() => source && void say({ t: 'here' }), HERE);
	await Promise.race([first, new Promise((done) => setTimeout(done, LATE))]);
	role ??= 'owner';
	return {
		id,
		role: () => role!,
		me,
		say,
		listen: race.set,
		onIsland: island.set,
		stop() {
			stopped = true;
			race.set(null);
			island.set(null);
			clearInterval(timer);
			document.removeEventListener('visibilitychange', seen);
			removeEventListener('pagehide', close);
			close();
		}
	};
}
