import { dealWords, type Reads } from '#lib/shared/find.ts';
import type { Hear } from '#lib/shared/together.ts';

// A round of "Loe ja leia" between two pages. The word goes only to the one who reads, and the things only to the one
// who finds, so neither page has what the other one has to tell. After each word they change.

const HELP = 2; // wrong ones until the first letter shows

interface Seat {
	reads: Reads;
	tell: (msg: Hear) => void;
}
export type Round = NonNullable<ReturnType<typeof createRound>>;

/** The first seat reads first. Null: one of them knows too few letters yet. */
export function createRound(seats: [Seat, Seat], random = Math.random) {
	const tasks = dealWords([seats[0].reads, seats[1].reads], random);
	if (!tasks) return null;
	let n = 0; // words found
	let misses = 0;

	function next() {
		misses = 0;
		const { word, things } = tasks![n];
		seats[n % 2].tell({ t: 'read', n, word });
		seats[1 - (n % 2)].tell({ t: 'seek', n, things });
	}
	return {
		next,
		/** A thing that seat `by` has tapped for word `at`. True: it was the last one. */
		tap(by: number, at: number, def: string): boolean {
			if (at !== n || by !== 1 - (n % 2)) return false; // tapped twice, or by the one who reads
			const { word, def: right } = tasks[n];
			if (def !== right) {
				const help = ++misses >= HELP ? { def: right, letter: word[0] } : null;
				seats[by].tell({ t: 'wrong', help });
				return false;
			}
			if (++n < tasks.length) return (next(), false);
			for (const s of seats) s.tell({ t: 'foundAll', things: tasks.map((t) => t.def) });
			return true;
		}
	};
}
