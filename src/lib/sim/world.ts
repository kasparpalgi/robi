import { aiStateOf, type AiState } from '#lib/shared/ai-state.ts';
import { Garage } from '#lib/shared/garage.ts';
import {
	Album,
	Challenge,
	P1,
	type FriendKind,
	type Halted,
	type Isle,
	type Job,
	type ObjectInstance,
	type RaceKind,
	type RobotId,
	type Treasure,
	type Vec3
} from '#lib/shared/save.ts';
import type { Intro } from './onboarding.ts';
import type { Ask } from './ask.ts';
import type { Seat, Trip } from './drive/seats.ts';
import type { Find } from './find.ts';
import type { Mark, Where } from './marks.ts';
import type { Match } from './match/match.ts';
import { newPlayer } from './players.ts';
import type { Quest } from './quest/quest.ts';
import type { Wash } from './quest/wash.ts';
import type { Race } from './race.ts';
import type { Ride } from './ride.ts';
import type { Row } from './robots/row.ts';
import type { Tag } from './tag/tag.ts';
import type { Secret } from './voyage/isle.ts';
import type { Voyage } from './voyage/voyage.ts';

// The world's state: the block grid, the objects, the players and the clock. Only sim commands
// (commands.ts) and the tick (tick.ts) change it. The renderer reads it.

export const SIZE = [64, 32, 64] as const;
/** One game day is 10 real minutes of 20 ticks a second (tick.ts). Here, so that nothing has to import the tick for it. */
export const TICKS_PER_DAY = 10 * 60 * 20;
export const TICKS_PER_HOUR = TICKS_PER_DAY / 24; // 500
export const DAWN = 6; // o'clock
export const DUSK = 20;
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
// Only on the second island (voyage/isle.ts):
export const SNOW = 54;
export const ICE = 55;
export const BARK = 56;
export const isBlock = (b: number) => Number.isInteger(b) && b >= 1 && b <= BARK;
/** Water is a block you can walk and build into. */
export const isSolid = (b: number) => b !== AIR && b !== WATER;

/** What happened, for the renderer and the robots to read (drainEvents, once a frame). */
export type GameEvent =
	| { t: 'dayBroke' | 'nightFell'; day: number }
	| { t: 'blockChanged'; at: Vec3 }
	| { t: 'objectPlaced' | 'objectChanged' | 'objectRemoved' | 'objectTapped'; id: string }
	| { t: 'robotSays'; robot: RobotId; line: string } // a voice id from the line bank
	| { t: 'shrug'; robot: RobotId }
	| { t: 'raceCount'; left: number } // 3, 2, 1, and 0: go! Also before football
	| { t: 'racePick' | 'racePlace'; lane: number }
	| { t: 'raceBump'; lane: number; by: 'log' | 'jassu' } // a boat spins
	| {
			t: 'raceTrick';
			lane: number;
			trick: 'push' | 'mud' | 'ice' | 'sand' | 'jump' | 'cone' | 'horn';
			cone?: number;
	  } // a rally car on the arrows, on soft ground, off the hump, against a cone, and 📯
	| { t: 'raceOver'; kind: RaceKind; level: number; won: boolean } // against a robot
	| { t: 'pairOver'; lane: number } // two at one computer: who has won
	// The adventure (quest/): its next step, water on something, something clean, a star, and the king's landing
	| { t: 'questStep'; step: Quest['step'] }
	| { t: 'questOver'; won: boolean }
	| { t: 'squirt' | 'gotStar' | 'jammed'; by: string }
	| { t: 'cleaned'; id: string; by: string; at: [number, number, number] }
	| { t: 'splat'; at: [number, number, number] }
	// Football (match/): a kick, the ball against a wall, a goal for a side, and the island is back
	| { t: 'kicked'; by: string }
	| { t: 'ballHit' | 'matchOver' }
	| { t: 'goal'; side: 0 | 1; won: boolean }
	// Tag (tag/): somebody has got jam on, the round is over (`won`: who did well), and the island is back
	| { t: 'caught'; id: string; by: string; at: [number, number, number] }
	| { t: 'tagWon'; won: string[] }
	| { t: 'tagOver' }
	// The second island (voyage/): the ship leaves, lands or turns home, a secret place is found, and home again
	| { t: 'voyageStep'; step: Voyage['step'] }
	| { t: 'secret'; place: Secret; by: string; at: [number, number, number] }
	| { t: 'voyageOver' }
	| { t: 'sled'; by: string; hop: boolean } // off it goes down the mountain, or flies off the ramp (voyage/sled.ts)
	// A car over a ramp, through a puddle, against a cone, or past three of them (drive/tricks.ts)
	| {
			t: 'trick';
			trick: 'jump' | 'splash' | 'cone' | 'slalom';
			id: string;
			at: [number, number, number];
	  }
	| { t: 'buildRow'; robot: RobotId } // a robot starts a new row of a build
	| { t: 'built'; min: Vec3; max: Vec3; asked: boolean }; // a robot has finished a build: its box, and whether the child asked for it

/** The exact value something had before a command changed it. Undo writes it back. */
export type Change = ({ at: Vec3; block: number } | { id: string; obj: ObjectInstance | null }) & {
	n?: number; // the write that changed it (marks.ts). None: from a save
	was?: Mark | null; // the mark before that write
};
export interface UndoEntry {
	by: string; // whose ↶ takes it back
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
	seat: Seat | null; // in a car or a boat (drive/seats.ts). Not saved
	away: boolean; // its computer is silent, or busy with a race: it stands still and yawns. Not saved
	avatar: { look: number; color: number };
	hat: number; // 0: none (quest/hats.ts)
	wash: Wash | null; // what it washes clean (quest/wash.ts). Not saved
	jam: number; // ticks that it is still covered in jam, and slow. Not saved
}

/** A robot (sim/robots/). Only `pos` and `queue` are saved; the rest is worked out again. */
export interface Robot {
	id: RobotId;
	pos: [number, number, number]; // feet
	queue: Job[]; // the current job first
	activity: 'idle' | 'walking' | 'working' | 'charging';
	goal: Vec3 | null; // where `path` leads
	path: Vec3[]; // the cells left to walk through
	aim: Vec3 | null; // the cell it is working on, for the renderer
	pause: number; // ticks left of a short piece of work, or of a rest between two activities
	wait: number; // ticks spent waiting for the child in this job
}

/** A chicken, a frog (animals.ts) or a friend from the adventure (quest/). Not saved: they belong to a coop, the lake or the album, and start there. */
export interface Animal {
	id: string;
	kind: 'hen' | 'frog' | FriendKind;
	home: Vec3; // it stays near here
	pos: [number, number, number];
	to: Vec3 | null; // the cell it is stepping to
	rest: number; // ticks until its next step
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
	players: Map<string, Player>; // by id, the first one first (players.ts)
	robots: Robot[];
	row: Row | null; // the row of cards a robot is doing (robots/row.ts). Not saved: a reload ends it after the card it is at
	halted: Halted[]; // the build that ✋ left half done (robots/help.ts)
	treasures: Treasure[];
	trips: Trip[]; // the cars and boats that somebody sits in (drive/). Not saved: they stand where they are
	animals: Animal[];
	ai: AiState; // what the robots remember. Saved on its own, as ai.json
	living: boolean; // the robots follow their day and animals wander (life.ts turns it on)
	calm: boolean; // the parent's "rahulik ehitamine": robots work but do not interrupt
	chatAt: number; // when a robot last said something nobody asked for
	reactAt: number; // when a robot last came to look at something new
	did: Record<string, number>; // the day something that happens once a day last happened
	intro: Intro | null; // the first five minutes, while they last (onboarding.ts)
	race: Race | null; // a race against a robot, while it lasts (race.ts). Not saved: a save has the island without it
	find: Find | null; // a round of "Loe ja leia", while it lasts (find.ts). Not saved either
	match: Match | null; // football, while it lasts (match/match.ts). Not saved either: a save has the island without it
	tag: Tag | null; // tag with jam, in the same way (tag/tag.ts)
	voyage: Voyage | null; // on the second island, in the same way (voyage/voyage.ts)
	quest: Quest | null; // the adventure with the animals in jam, while it lasts (quest/quest.ts). Not saved
	isle: Isle | null; // what has been built on the second island, for the next voyage (voyage/built.ts)
	album: Album; // the friends and stars from it, and from the second island
	challenge: Challenge; // how the races have gone for the child at this page (shared/profile.ts). Not saved here
	garage: Garage; // the child's rally car, its road and its best runs (shared/garage.ts). Not saved here either
	events: GameEvent[];
	undo: UndoEntry[]; // everybody's, the newest last. Not saved
	redo: UndoEntry[];
	marks: Map<Where, Mark>; // who has written where (marks.ts). Not saved: after a reload nothing is asked
	writes: number; // the writes of commands so far
	ask: Ask | null; // may this be removed? (ask.ts). Not saved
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

/** Makes all the blocks these, and tells only of those that change. */
export function layBlocks(world: World, blocks: Uint8Array) {
	blocks.forEach((b, i) => {
		if (b === world.blocks[i]) return;
		setBlock(world, [i % SX, Math.floor(i / (SX * SZ)), Math.floor(i / SX) % SZ], b);
	});
}

/** Puts, replaces (same id) or removes (null) an object. */
export function setObject(world: World, id: string, obj: ObjectInstance | null) {
	const had = world.objects.has(id);
	if (obj) world.objects.set(id, obj);
	else world.objects.delete(id);
	world.events.push({ t: obj ? (had ? 'objectChanged' : 'objectPlaced') : 'objectRemoved', id });
}

export const dayOf = (world: World) => Math.floor(world.time / TICKS_PER_DAY) + 1;
/** The time of day in hours, 0..24. */
export const hourOf = (world: World) => (world.time % TICKS_PER_DAY) / TICKS_PER_HOUR;
export const isNight = (world: World) => hourOf(world) < DAWN || hourOf(world) >= DUSK;

/** True the first time it is asked about `what` each game day. */
export function onceToday(world: World, what: string): boolean {
	const first = world.did[what] !== dayOf(world);
	world.did[what] = dayOf(world);
	return first;
}

export const drainEvents = (world: World): GameEvent[] => world.events.splice(0);

/** All air, 08:00 on day 1, one player in the middle. island.ts fills it. */
export function emptyWorld(seed: number, meta: { id?: string; createdAt?: string } = {}): World {
	return {
		id: meta.id ?? 'main',
		seed: seed >>> 0,
		createdAt: meta.createdAt ?? '',
		blocks: new Uint8Array(SX * SY * SZ),
		objects: new Map(),
		nextId: 1,
		time: 8 * TICKS_PER_HOUR,
		acc: 0,
		players: new Map([[P1, newPlayer([SX / 2 + 0.5, SY - 2, SZ / 2 + 0.5])]]),
		robots: [],
		row: null,
		halted: [],
		treasures: [],
		trips: [],
		animals: [],
		ai: aiStateOf({}),
		living: false,
		calm: false,
		chatAt: -Infinity,
		reactAt: -Infinity,
		did: {},
		intro: null,
		race: null,
		find: null,
		match: null,
		tag: null,
		voyage: null,
		quest: null,
		isle: null,
		album: Album.parse({}),
		challenge: Challenge.parse({}),
		garage: Garage.parse({}),
		events: [],
		undo: [],
		redo: [],
		marks: new Map(),
		writes: 0,
		ask: null
	};
}
