import type { RaceKind } from '#lib/shared/save.ts';
import { LEVELS } from '#lib/sim/challenge.ts';

/** Two people who race each other: after two losses in a row one of them needs less, until it wins again. Nobody says so. */
export function createHandicap() {
	const losses = [0, 0]; // in a row, of each lane
	const less = [0, 0];
	return {
		goal: (kind: RaceKind, level: number, lane: number) =>
			Math.max(2, LEVELS[kind][level].goal - less[lane]),
		won(winner: number) {
			for (const lane of [0, 1]) {
				losses[lane] = lane === winner ? 0 : losses[lane] + 1;
				less[lane] = Math.max(0, less[lane] + (lane === winner ? -1 : Number(losses[lane] > 1)));
			}
		}
	};
}
