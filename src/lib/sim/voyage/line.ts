import { hypot } from '../hypot.ts';

// Lines on the second island's ground (isle.ts): the stream, and the sledge run from the top of the mountain to the frozen lake.

export type Line = readonly (readonly [x: number, z: number])[];

export const STREAM: Line = [[36, 25], [45, 30], [45, 43]]; // prettier-ignore

/** Cuts the corners of a line, so that it bends. */
const rounded = (line: Line): Line => [
	line[0],
	...line.slice(1).flatMap(([x, z], i): Line => {
		const [ax, az] = line[i];
		const at = (k: number) => [ax + (x - ax) * k, az + (z - az) * k] as const;
		return [at(0.25), at(0.75)];
	}),
	line.at(-1)!
];
/** It passes a star at the beach and the ramp on its way, and goes on over the ice. */
export const RUN = rounded(
	rounded(rounded([[33.5, 15.5], [47, 15.5], [55, 22], [55, 31], [55, 41], [49, 48.5], [41, 48.5]])) // prettier-ignore
);

/** How far it is from a point to the nearest one of a line. */
export function fromLine(x: number, z: number, line: Line) {
	let near = Infinity;
	for (let i = 1; i < line.length; i++) {
		const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
		const [dx, dz] = [bx - ax, bz - az];
		const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
		near = Math.min(near, hypot(x - ax - dx * k, z - az - dz * k));
	}
	return near;
}
