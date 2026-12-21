import type { Job, ObjectInstance, RobotId, Vec3 } from '#lib/shared/save.ts';
import type { Ride } from './ride.ts';

// The world's state: the block grid, the objects, the player and the clock. Only sim commands
// (commands.ts) and the tick (tick.ts) change it. The renderer reads it.

export const SIZE = [64, 32, 64] as const;
/** One game day is 10 real minutes of 20 ticks a second (tick.ts). Here, so that nothing has to import the tick for it. */
export const TICKS_PER_DAY = 10 * 60 * 20;
const [SX, SY, SZ] = SIZE;

// Block ids: 0 is air, 1..48 are building blocks (12 colours × 4 materials), then the island's own.
export const AIR = 0;
export const COLORS = 12;
export const MATERIALS = ['wood', 'stone', 'glass', 'candy'] as const;
export const buildingBlock = (color: number, material: number) => 1 + material * COLORS + color;
export const GRASS = 49;
export const DIRT = 50;
export const SAND = 51;
export const ROCK = 52;
export const WATER = 53;
export const isBlock = (b: number) => Number.isInteger(b) && b >= 1 && b <= WATER;
/** Water is a block you can walk and build into. */
export const isSolid = (b: number) => b !== AIR && b !== WATER;

/** What happened, for the renderer and the robots to read (drainEvents, once a frame). */
export type GameEvent =
	| { t: 'dayBroke' | 'nightFell'; day: number }
	| { t: 'blockChanged'; at: Vec3 }
	| { t: 'objectPlaced' | 'objectChanged' | 'objectRemoved' | 'objectTapped'; id: string }
	| { t: 'robotSays'; robot: RobotId; line: string } // a voice id from the line bank
	| { t: 'buildRow'; robot: RobotId }; // a robot starts a new row of a build

/** The exact value something had before a command changed it. Undo writes it back. */
export type Change = { at: Vec3; block: number } | { id: string; obj: ObjectInstance | null };
export interface UndoEntry {
	group?: string; // a robot build's buildId: its commands share one entry
	changes: Change[];
}

export interface Player {
	pos: [number, number, number]; // feet, centred on the avatar's box
	vy: number;
	onGround: boolean;
	target: Vec3 | null; // where walkTo is going: the cell it was asked for, or the closest it can reach
	path: Vec3[]; // the cells left to walk through, the next first (path.ts)
	steer: { x: number; z: number; jump: boolean }; // held keys or stick: a direction, 0..1 long (a steer command)
	ride: Ride | null; // on a slide, a swing or a bed: not walking (ride.ts). Not saved
	avatar: { look: number; color: number };
}

/** A robot (sim/robots/). Only `pos` and `queue` are saved; the rest is worked out again. */
export interface Robot {
	id: RobotId;
	pos: [number, number, number]; // feet
	queue: Job[]; // the current job first
	activity: 'idle' | 'walking' | 'working';
	goal: Vec3 | null; // where `path` leads
	path: Vec3[]; // the cells left to walk through
	aim: Vec3 | null; // the cell it is working on, for the renderer
	pause: number; // ticks left of a short piece of work
}

export interface World {
	id: string;
	seed: number;
	createdAt: string;
	blocks: Uint8Array; // index(x, y, z)
	objects: Map<string, ObjectInstance>;
	nextId: number; // the next object is `o${nextId}`
	time: number; // ticks since day 1 began (tick.ts)
	acc: number; // real seconds not yet ticked
	player: Player;
	robots: Robot[];
	events: GameEvent[];
	undo: UndoEntry[]; // not saved
	redo: UndoEntry[];
}

export const index = (x: number, y: number, z: number) => x + SX * (z + SZ * y);

export function inBounds(at: readonly number[]): boolean {
	const [x, y, z] = at;
	return (
		at.length === 3 &&
		at.every(Number.isInteger) &&
		x >= 0 &&
		x < SX &&
		y >= 0 &&
		y < SY &&
		z >= 0 &&
		z < SZ
	);
}

/** The block at a whole-block position. Outside the grid is air. */
export function blockAt(world: World, x: number, y: number, z: number): number {
	return x >= 0 && x < SX && y >= 0 && y < SY && z >= 0 && z < SZ
		? world.blocks[index(x, y, z)]
		: AIR;
}

export function setBlock(world: World, at: Vec3, block: number) {
	world.blocks[index(...at)] = block;
	world.events.push({ t: 'blockChanged', at });
}

/** Puts, replaces (same id) or removes (null) an object. */
export function setObject(world: World, id: string, obj: ObjectInstance | null) {
	const had = world.objects.has(id);
	if (obj) world.objects.set(id, obj);
	else world.objects.delete(id);
	world.events.push({ t: obj ? (had ? 'objectChanged' : 'objectPlaced') : 'objectRemoved', id });
}

export const drainEvents = (world: World): GameEvent[] => world.events.splice(0);

/** All air, 08:00 on day 1, the player in the middle. island.ts fills it. */
export function emptyWorld(seed: number, meta: { id?: string; createdAt?: string } = {}): World {
	return {
		id: meta.id ?? 'main',
		seed: seed >>> 0,
		createdAt: meta.createdAt ?? '',
		blocks: new Uint8Array(SX * SY * SZ),
		objects: new Map(),
		nextId: 1,
		time: 8 * 500, // a game hour is 500 ticks (tick.ts)
		acc: 0,
		player: {
			pos: [SX / 2 + 0.5, SY - 2, SZ / 2 + 0.5],
			vy: 0,
			onGround: false,
			target: null,
			path: [],
			steer: { x: 0, z: 0, jump: false },
			ride: null,
			avatar: { look: 0, color: 0 }
		},
		robots: [],
		events: [],
		undo: [],
		redo: []
	};
}
