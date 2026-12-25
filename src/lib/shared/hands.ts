// Rock, paper, scissors: the rules, and the judge. Between two computers the judge is on the server (server/together.ts),
// and against a robot on the page itself (input/handsTool.ts), so that it needs no network.

export const HANDS = ['rock', 'paper', 'scissors'] as const;
export type Hand = (typeof HANDS)[number];
/** Best of five: who has won three times. A tie does not count. */
export const GOAL = 3;

const BEATS: Record<Hand, Hand> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
/** 0: the first hand wins, 1: the second. Null: a tie. */
export const winnerOf = ([a, b]: [Hand, Hand]) => (a === b ? null : BEATS[a] === b ? 0 : 1);

/** Both hands of the throw number `n`, and the throws won so far. The own one comes first in each. */
export interface Thrown {
	t: 'thrown';
	n: number;
	hands: [Hand, Hand];
	wins: [number, number];
}
export type Duel = ReturnType<typeof createDuel>;

/** Neither side is told anything before both have chosen. */
export function createDuel(tell: [(msg: Thrown) => void, (msg: Thrown) => void]) {
	let n = 0;
	const wins: [number, number] = [0, 0];
	let chosen: [Hand | null, Hand | null] = [null, null];
	return {
		/** What side `by` shows in the throw `at`. The first choice counts. True: it was the last throw. */
		choose(by: number, at: number, hand: Hand): boolean {
			if (at !== n || chosen[by] || wins.includes(GOAL)) return false;
			chosen[by] = hand;
			const [a, b] = chosen;
			if (!a || !b) return false;
			const winner = winnerOf([a, b]);
			if (winner !== null) wins[winner]++;
			chosen = [null, null];
			n++;
			tell[0]({ t: 'thrown', n: at, hands: [a, b], wins: [wins[0], wins[1]] });
			tell[1]({ t: 'thrown', n: at, hands: [b, a], wins: [wins[1], wins[0]] });
			return wins.includes(GOAL);
		}
	};
}
