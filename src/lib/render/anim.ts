import type { TapAction } from '#lib/sim/catalog/index.ts';

// What an object does when it is tapped, as a motion of the whole object: how far it moves along
// its own z axis (forward), up, how it turns and squashes. Pure maths, so it can be tested without
// a canvas. `t` is seconds since the tap; the result is null when the motion is over.

export interface Pose {
	y: number;
	z: number;
	rx: number;
	ry: number;
	rz: number;
	squash: number; // 1 = normal; below 1 is squashed flat
}

const REST: Pose = { y: 0, z: 0, rx: 0, ry: 0, rz: 0, squash: 1 };
const TAU = Math.PI * 2;

type Motion = (t: number, s: number) => Partial<Pose>; // s is how far through, 0..1
const there = (s: number) => Math.sin(Math.PI * s); // out and back again
const fade = (s: number) => 1 - s;

const WOBBLE: [number, Motion] = [
	0.45,
	(_, s) => ({ y: 0.12 * Math.abs(Math.sin(TAU * s)) * fade(s), squash: 1 - 0.08 * there(s) })
];

const MOTIONS: Partial<Record<TapAction, [number, Motion]>> = {
	shake: [0.9, (t, s) => ({ rz: Math.sin(t * 30) * 0.09 * fade(s) })],
	bounce: [
		0.7,
		(_, s) => ({
			y: 0.45 * Math.abs(Math.sin(TAU * s)) * fade(s),
			squash: 1 - 0.18 * Math.abs(Math.cos(TAU * s)) * fade(s)
		})
	],
	spin: [1.8, (_, s) => ({ ry: -TAU * (s * s * (3 - 2 * s)) })],
	roll: [1.4, (_, s) => ({ z: 0.9 * there(s), rx: 5 * there(s) })],
	wave: [1.3, (t, s) => ({ ry: 0.35 * Math.sin(t * 14) * fade(s) })],
	splash: [
		0.7,
		(t, s) => ({
			y: 0.08 * Math.sin(t * 22) * fade(s),
			squash: 1 - 0.06 * Math.sin(t * 22) * fade(s)
		})
	],
	drive: [3.2, (_, s) => ({ z: 4 * there(s) })],
	float: [
		3.6,
		(t, s) => ({ z: 3 * there(s), y: 0.08 * Math.sin(t * 6), rz: 0.05 * Math.sin(t * 5) })
	],
	rise: [4.2, (t, s) => ({ y: 5 * there(s), rz: 0.04 * Math.sin(t * 2.5) })],
	launch: [
		3.6,
		(t, s) => ({ y: 16 * there(s) ** 1.6, rz: s < 0.15 ? Math.sin(t * 60) * 0.03 : 0 })
	],
	trampoline: [0.7, (_, s) => ({ squash: 1 - 0.25 * Math.sin(TAU * s * 1.5) * fade(s) })]
};

/** The pose `t` seconds after a tap with this action, or null when it has finished. */
export function poseAt(action: TapAction, t: number): Pose | null {
	const [length, motion] = MOTIONS[action] ?? WOBBLE;
	if (t >= length) return null;
	return { ...REST, ...motion(t, t / length) };
}

/** How long a tap's motion lasts, in seconds. */
export const lengthOf = (action: TapAction) => (MOTIONS[action] ?? WOBBLE)[0];
