import type { World } from '#lib/sim/world.ts';
import type { Race } from '#lib/sim/race.ts';
import { widthOf } from '#lib/sim/course.ts';
import { ease } from './parts.ts';

// The camera of the speedboat race and the rally. It shows the whole course while the race counts down, then comes down behind
// the child's boat or car and rides along, further back at full speed. It looks the way the child has to go: out,
// and home again. At the end it stands still before the home island, low, so that the sky fits in.
// With two at this computer it never turns round, or the keys of one of them would turn too. It stands behind the last one,
// as far back as both need, and at the end on the other side, so that home and the fireworks are behind them.

const STILL = 28; // ticks of the countdown before it comes down
/** `ahead`: blocks in front, so that the next obstacle is always in the picture. `tilt`: a car is seen from lower down. */
const RIDES = {
	boat: { ahead: 3.4, away: 9.5, back: 0.45, tilt: 0 },
	car: { ahead: 4.5, away: 8, back: 0.35, tilt: -0.16 }
};
const ASIDE = 1.5; // at the end it looks past the pier: the buttons are on the other side (ui/RaceHud.svelte)
const ROOM = { ahead: 4.5, side: 1.5 }; // blocks round the two, so that what comes next is in the picture
const PITCH = 0.5; // how the camera looks down before any tilt (camera.ts)
const [HIGH, WIDE] = [0.4, 0.42]; // how far from its middle the picture is used: up and down, and to the sides of a square one
const LOW = -0.2; // the tilt at the end, for two
const LOOKS_OUT = Math.PI; // the avatar's yaw towards −z
const LOOKS_HOME = 0;

export interface View {
	at: number[];
	yaw: number;
	away: number;
	tilt: number;
}

/** From where both are in the picture: `rows` and `sides` are the places that have to be in it, along z and x. */
export function forBoth(rows: number[], sides: number[], tilt: number, aspect: number) {
	const middle = (all: number[]) => (Math.min(...all) + Math.max(...all)) / 2;
	const [x, z] = [middle(sides), middle(rows)];
	const [across, along] = [Math.max(...sides) - x, Math.max(...rows) - z];
	const [sin, cos] = [Math.sin(PITCH + tilt), Math.cos(PITCH + tilt)];
	return { x, z, away: along * cos + Math.max((along * sin) / HIGH, across / (WIDE * aspect)) };
}

export function createRide(world: World, kind: keyof typeof RIDES) {
	const { ahead, away, back, tilt } = RIDES[kind];
	let now: View | null = null;

	/** Has the race begun, so that it rides? It comes down from the view of the whole course. */
	function rides(race: Race | null, from: Pick<View, 'at' | 'away'>): race is Race {
		if (!race?.game[kind] || (race.step === 'count' && race.wait < STILL)) now = null;
		else now ??= { at: [...from.at], away: from.away, yaw: LOOKS_OUT, tilt: 0 };
		return now !== null;
	}
	/** Eases there, `quick` to follow. */
	function go(goal: Omit<View, 'yaw'>, dt: number, quick: number, back: number) {
		const view = now!;
		view.at = view.at.map((v, i) => v + (goal.at[i] - v) * ease(quick, dt));
		view.away += (goal.away - view.away) * ease(back, dt);
		view.tilt += (goal.tilt - view.tilt) * ease(2.2, dt);
	}
	return {
		/** For two at this computer. `at`: where their boats or cars are drawn. `aspect`: of the picture. */
		both(dt: number, from: Pick<View, 'at' | 'away'>, at: (readonly number[])[], aspect: number) {
			const { race } = world;
			if (!rides(race, from)) return;
			const over = race.step === 'over';
			const [x0, y0, z0] = race.at;
			const rows = at.flatMap(([, , z]) => [z - ROOM.ahead, z + ROOM.ahead]);
			if (over) rows.push(z0 + race.game.depth);
			const sides = at.flatMap(([x]) => [x - ROOM.side, x + ROOM.side]);
			if (over) sides.push(x0, x0 + widthOf(race.game) + 4 * ASIDE);
			const tilted = over ? LOW : 0;
			const { x, z, away } = forBoth(rows, sides, tilted, aspect);
			now!.yaw = over ? LOOKS_HOME : LOOKS_OUT;
			const quick = race.step === 'run' ? 8 : 2.2;
			go({ at: [x, y0 + 0.4, z], away, tilt: tilted }, dt, quick, quick);
		},
		/** `from`: the view it comes down from. `feet`: the child's boat or car, `speed` in blocks a second. */
		update(dt: number, from: Pick<View, 'at' | 'away'>, feet: readonly number[], speed: number) {
			const { race } = world;
			if (!rides(race, from)) return;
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
			now!.yaw = home || race.step === 'over' ? LOOKS_HOME : LOOKS_OUT;
			go(goal, dt, race.step === 'run' ? 4 : 2.2, 2.2);
		},
		view: () => now
	};
}
