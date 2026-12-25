import type { Child, News } from '#lib/shared/profile.ts';

// How long the child may play. The server says how many seconds are left; this counts the seconds
// the page is visible, tells the server every 15 seconds, calls `dusk` 2 minutes before the end and
// `end` when time is up.
// `speed` is for the end-to-end tests only (`?clock=60`: a minute passes in a second).

export interface PlayInfo {
	world: string;
	children: Child[]; // who can play
	tts: boolean; // the parent's switch for the voices
	stt: boolean; // 🎤 is on, and the server can turn speech into text
	ai: boolean; // the child may ask for anything: the ✨ card is there
	maker: boolean; // 🛠️ works here, for a child who may use it (server/maker.ts)
	calm: boolean; // the robots work, but do not interrupt
}

export async function getPlay(): Promise<PlayInfo | null> {
	try {
		const res = await fetch('/api/play', { signal: AbortSignal.timeout(3000) });
		return res.ok ? await res.json() : null;
	} catch {
		return null; // the server is away: play on
	}
}

const AGAIN = 5000; // ms

async function post(who: string, news: News): Promise<boolean> {
	try {
		const { status } = await fetch('/api/play', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ who, ...news }),
			keepalive: true
		});
		return status < 500;
	} catch {
		return false;
	}
}

/** Tells the server something about the child, again and again until it has heard. */
export async function tell(who: string, news: News) {
	while (!(await post(who, news))) await new Promise((r) => setTimeout(r, AGAIN));
}

const DUSK = 120; // seconds before the end

export function startClock(
	{ id, left }: Pick<Child, 'id' | 'left'>,
	{ dusk, end }: { dusk: () => void; end: () => void },
	speed = 1
) {
	let sent = 0; // seconds not yet told to the server
	let dark = false;
	let timer: ReturnType<typeof setInterval>;
	const report = async () => {
		const seconds = Math.floor(sent);
		if (seconds < 1 || speed !== 1) return;
		sent -= seconds;
		if (!(await post(id, { seconds }))) sent += seconds; // try again with the next report
	};
	const tick = () => {
		if (document.visibilityState !== 'visible') return;
		sent += speed / 4;
		left -= speed / 4;
		if (left <= DUSK && !dark) {
			dark = true;
			dusk();
		}
		if (left <= 0) {
			stop();
			void report();
			end();
		} else if (sent >= 15) void report();
	};
	function stop() {
		clearInterval(timer);
	}
	timer = setInterval(tick, 250);
	return stop;
}
