import type { RobotId } from '#lib/shared/save.ts';
import { ROBOT_IDS } from '../robots/walk.ts';
import type { World } from '../world.ts';
import type { Match } from './match.ts';

// Who plays on which side. The people are shared out evenly, and the robots take the free places. A side that is behind
// gets one more robot, but only if a person plays on it: nobody has to play against three.

export type Side = 0 | 1;
export interface Mate {
	id: string; // of a player, or a robot
	side: Side;
	keeps: boolean; // a robot that stays at its own goal
	runs: boolean; // a player that runs to the ball by itself, to kick it (the command `kick`)
	rest: number; // ticks until it can touch the ball again
}

export const isRobot = (id: string): id is RobotId => (ROBOT_IDS as readonly string[]).includes(id);
export const here = (world: World) =>
	[...world.players].filter(([, p]) => !p.away).map(([id]) => id);

/** Shares out the sides. Whoever is on one already stays there, as far as it goes. */
export function teamUp(world: World, { mates, goals }: Pick<Match, 'mates' | 'goals'>): Mate[] {
	const sideOf = (id: string) => mates.find((m) => m.id === id)?.side;
	const mate = (id: string, side: Side): Mate => {
		const { runs = false, rest = 0 } = mates.find((m) => m.id === id) ?? {};
		return { id, side, keeps: false, runs, rest };
	};
	const people = here(world);
	const team: Mate[] = people.flatMap((id) => {
		const side = sideOf(id);
		return side === undefined ? [] : [mate(id, side)];
	});
	const count = (side: Side) => team.filter((m) => m.side === side).length;
	for (const id of people)
		if (sideOf(id) === undefined) team.push(mate(id, count(0) <= count(1) ? 0 : 1));

	const robots = world.robots.map((r) => r.id);
	const all = team.length + robots.length;
	const places = [all >> 1, all >> 1]; // with an odd number, one robot looks on
	const behind: Side = goals[0] < goals[1] ? 0 : 1;
	if (goals[0] !== goals[1] && count(behind)) {
		places[behind] += 1;
		places[1 - behind] -= 1 - (all % 2);
	}
	const free = (side: Side) => places[side] - count(side);
	for (const id of robots) {
		const side = sideOf(id);
		if (side !== undefined && free(side) > 0) team.push(mate(id, side));
	}
	for (const id of robots) {
		if (team.some((m) => m.id === id)) continue;
		const side = ([0, 1] as const).find((s) => free(s) > 0);
		if (side !== undefined) team.push(mate(id, side));
	}
	for (const side of [0, 1] as const) {
		const keeper = team.find((m) => m.side === side && isRobot(m.id));
		if (keeper && count(side) > 1) keeper.keeps = true;
	}
	return team;
}
