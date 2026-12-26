import { hypot } from '../hypot.ts';
import { RAMP, heightAt } from './isle.ts';
import { RUN } from './line.ts';

// The sledge's way down the mountain of the second island: along RUN, smoothly over the steps of the ground, off the ramp and
// through the air, and out on the ice. Numbers only, so it is the same on every page.

type V = [number, number, number];

export const SLED_TICKS = 8 * 20;
const STEP = 0.5; // blocks from one point to the next
const LEAP = { from: RAMP.at[2], up: 2, length: 6, high: 1.3 }; // the ramp's low end (z), and the flight after it

/** A point every half block. */
function points(): V[] {
	const flat: [number, number][] = [];
	let left = 0; // until the next point
	RUN.slice(1).forEach(([x, z], i) => {
		const [ax, az] = RUN[i];
		const long = hypot(x - ax, z - az);
		for (; left < long; left += STEP)
			flat.push([ax + ((x - ax) * left) / long, az + ((z - az) * left) / long]);
		left -= long;
	});
	const near = <T>(list: T[], i: number, r: number) => list.slice(Math.max(0, i - r), i + r + 1);
	const ground = flat.map(([x, z]) => heightAt(Math.floor(x), Math.floor(z)));
	const top = ground.map((_, i) => Math.max(...near(ground, i, 3)));
	const ramp = flat.findIndex(([x, z]) => x > 50 && z >= LEAP.from);
	return flat.map(([x, z], i): V => {
		const round = near(top, i, 3);
		const s = (i - ramp) * STEP - LEAP.up; // blocks past the ramp's high end
		const k = s / LEAP.length;
		const up =
			s < 0 ? Math.max(0, 1 + s / LEAP.up) : k < 1 ? 1 - k + LEAP.high * 4 * k * (1 - k) : 0;
		return [x, round.reduce((a, b) => a + b) / round.length + up, z];
	});
}
const WAY = points();
const along = (t: number) => {
	const s = Math.min(1, t / SLED_TICKS);
	return s * s * (3 - 2 * s) * (WAY.length - 1);
};

/** Where the sledge is, `t` ticks after it set off. */
export function sledAt(t: number): V {
	const s = along(t);
	const i = Math.min(WAY.length - 2, Math.floor(s));
	return WAY[i].map((v, n) => v + (WAY[i + 1][n] - v) * (s - i)) as V;
}

/** The tick in which it flies off the ramp. */
export const HOP = Array.from({ length: SLED_TICKS }, (_, t) => t).find(
	(t) => sledAt(t)[0] > 50 && sledAt(t)[2] >= LEAP.from + LEAP.up
)!;
