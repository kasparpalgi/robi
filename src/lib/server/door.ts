import type { Door, Hear, Knock } from '#lib/shared/together.ts';
import type { Command } from '#lib/sim/commands.ts';

// A friend from another home, who has only the link for guests, may play on the child's island (doc/plan/12-adventures.md).
// The parent has to allow it at /vanem, and then the child says ✔ or ✖ each time somebody knocks. Somebody of the family has
// to be there all the time: a guest never saves the island, and never gives it to anybody.

export const FULL = 4; // players on an island. More of the family still get in
const LATER = 60_000; // ms until one who got ✖ may knock again

/** All that a guest can do there. No blocks, objects or robots, and no ↶ or ✋. */
const DOES = new Set<Command['t']>([
	'walkTo',
	'steer',
	'sit', // beside one of the family: a guest never drives
	'getOut',
	'wash',
	'kick',
	'chase',
	'sled',
	'wear',
	'chooseAvatar'
]);
export const guestDoes = (cmd: Command) => DOES.has(cmd.t);

/** What the door needs to know about a page. */
export interface Caller {
	guest: boolean; // came with the link for guests
	world: string;
	live: boolean;
	tell: (msg: Hear) => void;
	playing: boolean; // a guest that has been let in
	knock: Knock | null; // a guest that waits for the child's answer
	refused: number; // when it got ✖
	told: string; // the last news from here
}
export const newCaller = () => ({ playing: false, knock: null, refused: -Infinity, told: '' });

export function createDoor<P extends Caller>(pages: Map<string, P>, now: () => number) {
	let allowed = false; // the parent's switch
	let count = 0;

	/** The pages that play on an island: the family's, and the guests that are in. */
	const sharers = (world: string) =>
		[...pages.values()].filter((p) => p.world === world && (!p.guest || p.playing));
	const room = (world: string) => {
		const here = sharers(world);
		return allowed && here.length < FULL && here.some((p) => !p.guest && p.live);
	};
	const waiting = (world: string) =>
		[...pages.values()]
			.filter((p) => p.world === world && p.knock)
			.sort((a, b) => a.knock!.n - b.knock!.n);

	function doorOf(p: P): Door {
		if (p.playing) return 'in';
		if (!room(p.world)) return 'shut';
		if (p.knock) return 'asked';
		return now() - p.refused < LATER ? 'shut' : 'open';
	}
	function tell(p: P, msg: Hear) {
		const text = JSON.stringify(msg);
		if (text !== p.told) p.tell(msg);
		p.told = text;
	}

	return {
		sharers,
		room,
		allow: (yes: boolean) => void (allowed = yes),
		knock(p: P, face: Omit<Knock, 'n'> | null) {
			p.knock = face && doorOf(p) === 'open' ? { ...face, n: ++count } : null;
		},
		/** The answer to the knock number `n`. Returns the guest that may come in. */
		answer(world: string, n: number, yes: boolean): P | undefined {
			const guest = waiting(world).find((p) => p.knock!.n === n);
			if (!guest) return;
			guest.knock = null;
			if (yes && room(world)) return guest;
			guest.refused = now();
		},
		/** Tells each guest how the door is, and the family who knocks, when that has changed. */
		news() {
			for (const p of pages.values()) {
				if (!p.guest) continue;
				const door = doorOf(p);
				if (door !== 'asked') p.knock = null;
				tell(p, { t: 'door', door });
			}
			for (const p of pages.values())
				if (!p.guest) tell(p, { t: 'knock', at: waiting(p.world)[0]?.knock ?? null });
		}
	};
}
