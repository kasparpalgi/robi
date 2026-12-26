import type { World } from '#lib/sim/world.ts';
import { widthOf } from '#lib/sim/course.ts';
import { ease } from './parts.ts';

// The camera of the speedboat race and the rally. It shows the whole course while the race counts down, then comes down behind
// the child's boat or car and rides along, further back at full speed. It looks the way the child has to go: out,
// and home again. At the end it stands still before the home island, low, so that the sky fits in.

const STILL = 28; // ticks of the countdown before it comes down
/** `ahead`: blocks in front, so that the next obstacle is always in the picture. `tilt`: a car is seen from lower down. */
const RIDES = {
	boat: { ahead: 3.4, away: 9.5, back: 0.45, tilt: 0 },
	car: { ahead: 4.5, away: 8, back: 0.35, tilt: -0.16 }
};
const ASIDE = 1.5; // at the end it looks past the pier: the buttons are on the other side (ui/RaceHud.svelte)
const LOOKS_OUT = Math.PI; // the avatar's yaw towards −z
const LOOKS_HOME = 0;

export interface View {
	at: number[];
	yaw: number;
	away: number;
	tilt: number;
}

export function createRide(world: World, kind: keyof typeof RIDES) {
	const { ahead, away, back, tilt } = RIDES[kind];
	let now: View | null = null;
	return {
		/** `from`: the view it comes down from. `feet`: the child's boat or car, `speed` in blocks a second. */
		update(dt: number, from: Pick<View, 'at' | 'away'>, feet: readonly number[], speed: number) {
			const { race } = world;
			if (!race?.game[kind] || (race.step === 'count' && race.wait < STILL)) return (now = null);
			now ??= { at: [...from.at], away: from.away, yaw: LOOKS_OUT, tilt: 0 };
			const [x0, y0, z0] = race.at;
			const middle = x0 + widthOf(race.game) / 2;
			const home = race.game.goalOf(race, 0)[2] > feet[2];
			const goal =
				race.step === 'over'
					? { at: [middle + ASIDE, y0 + 2, z0 + race.game.depth - 2.5], away: 15, tilt: -0.36 }
					: {
							at: [feet[0] + (middle - feet[0]) * 0.3, y0 + 0.4, feet[2] + (home ? ahead : -ahead)],
							away: away + speed * back,
							tilt
						};
			now.yaw = home || race.step === 'over' ? LOOKS_HOME : LOOKS_OUT;
			const k = ease(race.step === 'run' ? 4 : 2.2, dt);
			now.at = now.at.map((v, i) => v + (goal.at[i] - v) * k);
			now.away += (goal.away - now.away) * ease(2.2, dt);
			now.tilt += (goal.tilt - now.tilt) * ease(2.2, dt);
			return now;
		},
		view: () => now
	};
}
