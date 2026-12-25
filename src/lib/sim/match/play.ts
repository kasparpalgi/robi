import type { Vec3 } from '#lib/shared/save.ts';
import { hypot } from '../hypot.ts';
import { createRng } from '../rng.ts';
import type { World } from '../world.ts';
import { RADIUS } from './ball.ts';
import { GOAL, inside, lineOf, middleOf } from './field.ts';
import type { Match } from './match.ts';
import { isRobot, type Mate } from './team.ts';

// How the ball is kicked, and how the robots play: one stays at its own goal, the others run after the ball. They are slower
// than a child, and rest after every kick.

type Way = [number, number]; // along the ground, x and z

const REACH = 0.5 + RADIUS; // blocks from the middle of whoever touches the ball
const PERSON = { power: 8.5, rest: 10, wide: 1.4, off: 0.26 }; // `wide` and `off`: how far beside the middle of the goal, there and for each block of the way
const ROBOT = { power: 7.5, rest: 30, wide: 1.6, off: 0.24 };
const [RUNS, KEEPS] = [2.4 / 20, 1.5 / 20]; // blocks a tick
const HELP = 0.55; // how much a kick with the keys is turned to the goal, when it goes about there
const HIGH = 2.6; // blocks a second upwards
const FLIES = 5; // ticks that a kicked ball is nobody's, so that two who come at once do not kick it back and forth

const unit = ([x, z]: Way): Way => {
	const far = hypot(x, z) || 1;
	return [x / far, z / far];
};

/** Whoever comes to the ball kicks it: `at` is where they are, and `came` how far they came in this tick. */
export function play(world: World, match: Match, m: Mate, at: readonly number[], came: Way) {
	const { pos, v, off: flies } = match.ball;
	const to: Way = [pos[0] - at[0], pos[2] - at[2]];
	if (m.rest || flies || hypot(...to) > REACH || pos[1] - at[1] > 1.8) return;
	const goal: Way = [lineOf(match.at, 1 - m.side) - pos[0], middleOf(match.at)[2] - pos[2]];
	const { power, rest, wide, off } = isRobot(m.id) ? ROBOT : PERSON;
	let way: Way;
	if (m.runs || isRobot(m.id)) {
		const rng = createRng(world.seed ^ (match.time * 31 + match.mates.indexOf(m)));
		const beside = (rng.next() * 2 - 1) * (wide + off * hypot(...goal));
		way = unit([goal[0], goal[1] + beside]);
	} else {
		if (hypot(...came) < 0.02) return stop(v, unit(to));
		const [a, b, g] = [unit(came), unit(to), unit(goal)];
		way = unit([a[0] + b[0] / 2, a[1] + b[1] / 2]);
		if (way[0] * g[0] + way[1] * g[1] > 0.6)
			way = unit([way[0] + g[0] * HELP, way[1] + g[1] * HELP]);
	}
	Object.assign(match.ball, { v: [way[0] * power, HIGH, way[1] * power], off: FLIES });
	m.rest = rest;
	m.runs = false;
	world.events.push({ t: 'kicked', by: m.id });
}

/** The ball bounces softly from somebody who stands still. */
function stop(v: [number, number, number], away: Way) {
	const into = v[0] * away[0] + v[2] * away[1];
	if (into >= 0) return;
	v[0] -= 1.4 * into * away[0];
	v[2] -= 1.4 * into * away[1];
}

/** Every robot that plays, for a tick. */
export function runRobots(world: World, match: Match) {
	const { ball, at } = match;
	for (const m of match.mates) {
		const robot = world.robots.find((r) => r.id === m.id);
		if (!robot) continue;
		const [x, , z] = robot.pos;
		const middle = middleOf(at)[2];
		const most = GOAL / 2 - 0.4;
		const [tx, tz] = m.keeps
			? [
					lineOf(at, m.side) + (m.side ? -0.9 : 0.9),
					Math.min(middle + most, Math.max(middle - most, ball.pos[2]))
				]
			: [ball.pos[0], ball.pos[2]];
		const [dx, dz] = [tx - x, tz - z];
		const far = hypot(dx, dz);
		const k = m.rest ? 0 : Math.min(1, (m.keeps ? KEEPS : RUNS) / (far || 1));
		robot.pos = inside(at, [x + dx * k, at[1], z + dz * k]);
		robot.activity = k && far > 0.1 ? 'walking' : 'idle';
		robot.aim = [ball.pos[0] - 0.5, at[1], ball.pos[2] - 0.5] as Vec3;
		play(world, match, m, robot.pos, [dx * k, dz * k]);
	}
}
