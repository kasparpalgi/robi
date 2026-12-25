import { playerOf } from '../players.ts';
import { stand } from '../aside.ts';
import type { Player, World } from '../world.ts';
import { newBall } from './ball.ts';
import { lineOf, middleOf } from './field.ts';
import type { Match } from './match.ts';
import { isRobot, teamUp } from './team.ts';

// Where everybody stands when the ball is in the middle, and how they hop for joy.

export const SECOND = 20; // ticks
const HOP = 14; // ticks of a robot's hop for joy

/** The ball in the middle, and everybody on their own half. */
export function kickOff(world: World, match: Match) {
	const { at } = match;
	match.ball = newBall(at);
	match.mates = teamUp(world, match);
	const [x, y, z] = middleOf(at);
	const places = [0, 0];
	for (const m of match.mates) {
		const back = m.side ? 1 : -1;
		const n = places[m.side];
		if (!m.keeps) places[m.side]++;
		const pos: Player['pos'] = m.keeps
			? [lineOf(at, m.side) - back, y, z]
			: [x + back * (3 + n), y, z + [0, 3, -3][n % 3]];
		m.rest = isRobot(m.id) ? SECOND : 0; // a person is the first at the ball
		m.runs = false;
		const robot = world.robots.find((r) => r.id === m.id);
		if (robot) robot.pos = pos;
		else {
			const p = playerOf(world, m.id);
			stand(p);
			Object.assign(p, { pos, vy: 0 });
		}
	}
	for (const r of world.robots) {
		if (match.mates.some((m) => m.id === r.id)) continue;
		r.pos = [x, y + 1, at[2] + 0.5]; // on the wall: it looks on
		r.activity = 'idle';
		r.aim = [x - 0.5, y, z];
	}
}

/** One tick of somebody's hop for joy, on the ground at `floor`. */
export function hop(world: World, id: string, wait: number, floor: number) {
	const up = (wait % HOP) / HOP;
	const robot = world.robots.find((r) => r.id === id);
	if (!robot) return void (playerOf(world, id).steer.jump = true);
	robot.activity = 'idle';
	robot.pos = [robot.pos[0], floor + 2.4 * up * (1 - up), robot.pos[2]];
}

/** The side that has the goal hops for joy, and at the end both do. */
export function rejoice(world: World, { step, last, mates, wait, at }: Match) {
	for (const { id, side } of mates) {
		const robot = world.robots.find((r) => r.id === id);
		if (step === 'over' || side === last) hop(world, id, wait, at[1]);
		else if (robot)
			Object.assign(robot, { activity: 'idle', pos: [robot.pos[0], at[1], robot.pos[2]] });
	}
}
