import { createWorld } from '#lib/sim/island.ts';
import { load, toSave } from '#lib/sim/serialize.ts';
import type { World } from '#lib/sim/world.ts';

// The world lives on the server (`/api/world`). The game loads it on start and saves it every 30
// seconds when something changed, and when the page is hidden. The child never sees an error:
// when the server is away the game keeps going and tries again.

const EVERY = 30_000;
const RETRY = 5_000;
const SHOWN = 800; // the cloud pulses at least this long

type Probe = { state: 'none' } | { state: 'found'; json: unknown } | { state: 'down' };

async function probe(url: string): Promise<Probe> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
		if (res.status === 204) return { state: 'none' };
		if (res.ok) return { state: 'found', json: await res.json() };
	} catch {
		/* the server is away */
	}
	return { state: 'down' };
}

export interface Saver {
	/** Saves now if something changed. Resolves when done; a failure schedules a retry. */
	flush(): Promise<void>;
	/** Does this page save the island? On a shared one only the page that has it does (lib/together.ts). */
	hold(yes: boolean): void;
	stop(): void;
}

const urlOf = (id: string, page: string) =>
	`/api/world?${new URLSearchParams({ id, ...(page && { page }) })}`;

/**
 * The saved world, or a new one from a random seed (`fresh`). `busy` is told when a save starts and ends.
 * A `visitor` (lib/together.ts) never saves: the island belongs to the page that opened it first. `page` is the id of
 * this one: when another page has got the island since, the server keeps the save apart as a copy (/vanem) and says 409.
 */
export async function openWorld(
	id: string,
	busy: (b: boolean) => void = () => {},
	visitor = false,
	page = ''
) {
	const url = urlOf(id, page);
	const first = await probe(url);
	let world: World | undefined;
	let state = first.state;
	if (first.state === 'found') {
		try {
			world = load(first.json);
		} catch {
			state = 'down'; // a damaged file is never overwritten
		}
	}
	// Until the server has answered "nothing saved" or "this", a new world must not be saved
	// over a world that is really there.
	const ready = state !== 'down';
	world ??= createWorld(crypto.getRandomValues(new Uint32Array(1))[0], {
		id,
		createdAt: new Date().toISOString()
	});

	if (visitor) return { world, saver: NONE, fresh: false };
	const saver = createSaver(world, url, busy, { ready, saved: state === 'found' });
	saver.hold(true); // a brand-new world is stored at once
	return { world, saver, fresh: state === 'none' };
}

const NONE: Saver = { flush: async () => {}, hold() {}, stop() {} };

/** For a page that has joined an island: it saves nothing until the island is its own. */
export const joinedSaver = (world: World, busy: (b: boolean) => void, page: string) =>
	createSaver(world, urlOf(world.id, page), busy, { ready: true, saved: false });

/** `ready`: the server is known to have this world, or none. `saved`: it has it as it is now. */
function createSaver(
	world: World,
	url: string,
	busy: (b: boolean) => void,
	{ ready, saved }: { ready: boolean; saved: boolean }
): Saver {
	const keyOf = () => JSON.stringify({ ...toSave(world, ''), clock: null }); // time alone is no change
	const body = () => JSON.stringify({ ...toSave(world, new Date().toISOString()), ai: world.ai }); // the server keeps `ai` in its own file
	let lastKey = saved ? keyOf() : '';
	let holds = false; // false: another page has the island
	let queue = Promise.resolve();
	let retry: ReturnType<typeof setTimeout> | undefined;
	let pulse: ReturnType<typeof setTimeout> | undefined;

	/** A save that is already running may have missed the last change, so this one comes after it. */
	const flush = () => (queue = queue.then(save));

	async function save() {
		clearTimeout(retry);
		if (!holds) return;
		try {
			if (!ready) {
				const now = await probe(url);
				if (now.state === 'found') return location.reload(); // it was there all along
				if (now.state === 'down') throw new Error('down');
				ready = true;
			}
			const key = keyOf();
			if (key === lastKey) return;
			clearTimeout(pulse);
			busy(true);
			const text = body();
			const res = await fetch(url, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: text,
				keepalive: text.length < 60_000
			});
			if (res.status === 409) return ((holds = false), (lastKey = ''), busy(false));
			if (!res.ok) throw new Error(String(res.status));
			lastKey = key;
			pulse = setTimeout(() => busy(false), SHOWN);
		} catch {
			busy(false);
			retry = setTimeout(flush, RETRY);
		}
	}

	/** Called as the page goes away: a beacon outlives it. */
	function beacon() {
		const key = keyOf();
		if (!ready || !holds || key === lastKey) return;
		if (navigator.sendBeacon(url, new Blob([body()], { type: 'application/json' }))) lastKey = key;
	}
	const hidden = () => document.visibilityState === 'hidden' && beacon();
	const timer = setInterval(flush, EVERY);
	document.addEventListener('visibilitychange', hidden);
	addEventListener('pagehide', beacon);
	return {
		flush,
		hold(yes) {
			holds = yes;
			if (!yes) lastKey = ''; // somebody else saves now
			if (yes) void flush();
		},
		stop() {
			clearInterval(timer);
			clearTimeout(retry);
			document.removeEventListener('visibilitychange', hidden);
			removeEventListener('pagehide', beacon);
		}
	};
}
