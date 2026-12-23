// How long the child may play. The server says how many seconds are left; this counts the seconds
// the page is visible, tells the server every 15 seconds, calls `dusk` 2 minutes before the end and
// `end` when time is up.
// `speed` is for the end-to-end tests only (`?clock=60`: a minute passes in a second).

export interface PlayInfo {
	world: string;
	left: number;
	session: number;
	tts: boolean; // the parent's switch for the voices
	stt: boolean; // 🎤 is on, and the server can turn speech into text
	ai: boolean; // the child may ask for anything: the ✨ card is there
	raceLevel: number; // how hard the 🏆 races are: 0..2
	reading: boolean; // big capitals, and words spelled out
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

const DUSK = 120; // seconds before the end

export function startClock(
	left: number,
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
		try {
			await fetch('/api/play', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ seconds }),
				keepalive: true
			});
		} catch {
			sent += seconds; // try again with the next report
		}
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
