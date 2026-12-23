import type { Hear, Say } from '#lib/shared/together.ts';

// The other computers that have the game open (server/together.ts). The first one on an island saves it, and the
// rest are visitors. The page is connected only while it is on the screen: a tab in the background holds no island.

const HERE = 5000; // ms between two signs of life
const AGAIN = 2000; // ms until a broken connection is tried again
const LATE = 3000; // the game does not wait longer for the server

export interface Together {
	/** The random id of this page. The server takes a save only from the page that has the island. */
	id: string;
	/** Somebody else has this island open: nothing here is saved. */
	visitor: boolean;
	say(msg: Say): Promise<boolean>;
	/** Who hears what the server says. What has come before is told at once. */
	listen(ear: (msg: Hear) => void): void;
	stop(): void;
}

export async function joinTogether(world: string): Promise<Together> {
	const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
		b.toString(16).padStart(2, '0')
	).join('');
	const url = `/api/together?${new URLSearchParams({ id, world })}`;
	let source: EventSource | null = null;
	let ear: ((msg: Hear) => void) | null = null;
	let early: Hear[] = [];
	let known: (visitor: boolean) => void;
	const first = new Promise<boolean>((done) => (known = done));
	let visitor: boolean | null = null;
	let stopped = false;

	function heard(msg: Hear) {
		if (msg.t === 'role') {
			if (visitor === null) known(msg.visitor);
			// The island is somebody else's now, or was meanwhile: start again with what is saved.
			else if (msg.visitor !== visitor || (!visitor && !msg.same)) return location.reload();
		}
		if (ear) ear(msg);
		else early.push(msg);
	}
	function open() {
		if (source || stopped) return;
		const was = visitor === null ? '' : `&was=${visitor ? 'visitor' : 'owner'}`;
		source = new EventSource(url + was);
		source.onmessage = (e) => heard(JSON.parse(e.data));
		source.onerror = () => {
			known(false); // the server is away: play on, as before
			again();
		};
	}
	/** The browser's own reconnecting gives up at the first error page, and does not say what this page was. */
	function again() {
		source?.close();
		source = null;
		ear?.({ t: 'left' });
		setTimeout(seen, AGAIN);
	}
	const bye = () => navigator.sendBeacon(url, JSON.stringify({ t: 'bye' } satisfies Say));
	function close() {
		if (!source) return;
		source.close();
		source = null;
		bye();
		ear?.({ t: 'left' });
	}
	const seen = () => (document.visibilityState === 'hidden' ? close() : open());

	/** The status of the answer, or 0 when there is none. */
	async function post(msg: Say): Promise<number> {
		try {
			const res = await fetch(url, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(msg),
				signal: AbortSignal.timeout(LATE)
			});
			return res.status;
		} catch {
			return 0;
		}
	}

	open();
	document.addEventListener('visibilitychange', seen);
	addEventListener('pagehide', close);
	const timer = setInterval(async () => {
		const asked = source;
		// 410: the server has let go of this page, which was asleep. The connection may still look open.
		if (asked && (await post({ t: 'here' })) === 410 && source === asked) again();
	}, HERE);
	visitor = await Promise.race([
		first,
		new Promise<boolean>((done) => setTimeout(() => done(false), LATE))
	]);
	return {
		id,
		visitor,
		say: async (msg) => (await post(msg)) === 204,
		listen(to) {
			ear = to;
			for (const msg of early) to(msg);
			early = [];
		},
		stop() {
			stopped = true;
			ear = null;
			clearInterval(timer);
			document.removeEventListener('visibilitychange', seen);
			removeEventListener('pagehide', close);
			close();
		}
	};
}
