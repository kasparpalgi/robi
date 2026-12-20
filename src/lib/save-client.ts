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
	stop(): void;
}

/** The saved world, or a new one from a random seed. `busy` is told when a save starts and ends. */
export async function openWorld(id: string, busy: (b: boolean) => void = () => {}) {
	const url = `/api/world?id=${encodeURIComponent(id)}`;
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
	let ready = state !== 'down';
	world ??= createWorld(crypto.getRandomValues(new Uint32Array(1))[0], {
		id,
		createdAt: new Date().toISOString()
	});

	const keyOf = () => JSON.stringify({ ...toSave(world, ''), clock: null }); // time alone is no change
	let lastKey = state === 'found' ? keyOf() : '';
	let working = false;
	let retry: ReturnType<typeof setTimeout> | undefined;

	async function flush() {
		if (working) return;
		working = true;
		clearTimeout(retry);
		try {
			if (!ready) {
				const now = await probe(url);
				if (now.state === 'found') return location.reload(); // it was there all along
				if (now.state === 'down') throw new Error('down');
				ready = true;
			}
			const key = keyOf();
			if (key === lastKey) return;
			busy(true);
			const body = JSON.stringify(toSave(world!, new Date().toISOString()));
			const res = await fetch(url, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body,
				keepalive: body.length < 60_000
			});
			if (!res.ok) throw new Error(String(res.status));
			lastKey = key;
			await new Promise((r) => setTimeout(r, SHOWN));
		} catch {
			retry = setTimeout(flush, RETRY);
		} finally {
			working = false;
			busy(false);
		}
	}

	/** Called as the page goes away: a beacon outlives it. */
	function beacon() {
		const key = keyOf();
		if (!ready || key === lastKey) return;
		const body = JSON.stringify(toSave(world!, new Date().toISOString()));
		if (navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))) lastKey = key;
	}
	const hidden = () => document.visibilityState === 'hidden' && beacon();
	const timer = setInterval(flush, EVERY);
	document.addEventListener('visibilitychange', hidden);
	addEventListener('pagehide', beacon);
	flush(); // a brand-new world is stored at once

	const saver: Saver = {
		flush,
		stop() {
			clearInterval(timer);
			clearTimeout(retry);
			document.removeEventListener('visibilitychange', hidden);
			removeEventListener('pagehide', beacon);
		}
	};
	return { world, saver };
}
