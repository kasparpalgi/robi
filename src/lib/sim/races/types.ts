import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import type { Friend, Race, Side } from '../race.ts';
import type { Player, Robot, World } from '../world.ts';
import { hypot } from '../hypot.ts';
import { mateOf, playerOf } from '../players.ts';

export type Point = readonly [number, number, number];

/**
 * One of the races (race.ts): its course, what a runner has to do there and how a robot does it.
 * Every lane has the same course and follows the same rules, so a friend can take the robot's place (#32).
 */
export interface RaceGame {
	rival: RobotId;
	lines: string; // what its lines begin with: Goal, Cheer, Won and Lost
	boat?: number; // the runners sit in speedboats this fast (blocks a second), and cannot jump
	car?: number; // or in rally cars. Where such a race is, the island is not drawn, and the camera rides along
	lane: number; // cells from one lane to the next: the lane itself and a wall
	depth: number;
	start: number; // z of the runners at the start
	top: number; // how many blocks up a tap can lead: 0 is only along the ground
	/** The block on the ground of the course, `off` cells from the middle of a lane. The wall is not its own. */
	partAt(off: number, dz: number, lane: number, race: Race): number;
	/** Marks on the ground and objects, once the blocks are there. */
	furnish?(world: World, race: Race): void;
	/** Something that moves by itself, every tick of the run. */
	tick?(world: World, race: Race): void;
	/** How fast the runner of a lane goes just now, where that changes. */
	pace?(race: Race, lane: number, pos: Point): number;
	/** Which way it really goes when it wants to go `to` (blocks a second along x and z), where the ground is slippery. */
	slide?(race: Race, lane: number, pos: Point, to: [number, number]): [number, number];
	/** What the runner in a lane goes to next, where a tap always finds it. */
	goalOf(race: Race, lane: number): Point;
	/** A runner at `pos` takes or brings what it is close enough to. True if it did. */
	reach(world: World, race: Race, lane: number, pos: Point): boolean;
	/** One tick of a robot's run, `step` blocks long. */
	drive(world: World, race: Race, lane: number, robot: Robot, step: number): void;
	/** Where the winner's flag goes. */
	flag(race: Race, lane: number): Vec3;
}

/** How fast its runners go when they ride in something. */
export const rideOf = ({ boat, car }: RaceGame) => boat ?? car;

/** Do two at one computer (lib/pair.ts) run against each other? */
export const forTwo = ({ sides }: Race) => sides[1].who === 'mate';
const idOf = ({ by }: Race, { who }: Side) =>
	who === 'child' ? by : who === 'mate' ? mateOf(by) : null;
/** What a player runs as, if it is in the race on this page. */
export const roleOf = (race: Race, id: string) =>
	race.sides.find((s) => idOf(race, s) === id)?.who ?? null;
/** The player of this page in a lane, if there is one. */
export function playerIn(world: World, race: Race, lane: number): Player | null {
	const id = idOf(race, race.sides[lane]);
	return id === null ? null : playerOf(world, id);
}
/** Whoever runs in a lane. */
export const runnerIn = (world: World, race: Race, lane: number): Player | Robot | Friend =>
	playerIn(world, race, lane) ??
	world.robots.find((r) => r.id === race.sides[lane].who) ??
	race.friend!;

export const near = ([x, , z]: Point, [gx, , gz]: Point, reach: number) =>
	hypot(x - gx, z - gz) < reach;

/** A robot that runs straight along its lane: back with something in hand, and there without. */
export const ahead = (side: Side, towards: 1 | -1) => (side.has ? towards : -towards);
