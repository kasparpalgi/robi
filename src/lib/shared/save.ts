import { z } from 'zod';

// The world save, `world.json` (doc/plan/05-data-models.md). Each type is z.infer of its schema.
// A later task adds its own fields with `.default(…)`, so an older file still loads. Only a change
// that breaks old files bumps SAVE_VERSION and adds a migration below.

const int = z.int();

export const Vec3 = z.tuple([int, int, int]); // whole blocks, y is up
export type Vec3 = z.infer<typeof Vec3>;
export const Rot = z.literal([0, 1, 2, 3]); // quarter turns
export type Rot = z.infer<typeof Rot>;
export const Size = z.enum(['S', 'M', 'L']);
export type Size = z.infer<typeof Size>;

/** A placed object. Instances are never changed in place: an edit stores a new one. */
export const ObjectInstance = z.object({
	id: z.string(),
	defId: z.string(), // a catalogue id
	at: Vec3,
	rot: Rot,
	size: Size,
	colors: z.array(int), // palette indexes, one per colour slot. A missing slot keeps its default
	buildId: z.string().optional(), // part of a robot build (one undo)
	state: z.record(z.string(), z.union([z.number(), z.boolean()])).optional() // door open, lamp on…
});
export type ObjectInstance = z.infer<typeof ObjectInstance>;

export const RobotId = z.enum(['kopp', 'tilk', 'piilu']);
export type RobotId = z.infer<typeof RobotId>;
/** What a robot can do (doc/plan/04-ai-agents.md › Capabilities). */
export const Capability = z.enum([
	'move',
	'build',
	'collect',
	'plant',
	'water',
	'harvest',
	'explore',
	'talk',
	'transport',
	'help',
	'create'
]);
export type Capability = z.infer<typeof Capability>;

/** One job in a robot's queue. `args` are checked against the capability (sim/robots/capabilities.ts). */
export const Job = z.object({
	id: z.string(),
	source: z.enum(['child', 'schedule', 'reaction', 'ai']),
	cap: Capability,
	args: z.record(z.string(), z.unknown()),
	step: int.min(0), // how far it got, so a build resumes after a reload
	by: z.string().optional(), // the player who ordered it. None: the first one
	buildId: z.string().optional(), // the build it belongs to: its blocks share one undo entry
	after: z.string().optional() // waits until no robot has this job left
});
export type Job = z.infer<typeof Job>;

export const RobotSave = z.object({
	id: RobotId,
	pos: z.tuple([z.number(), z.number(), z.number()]), // feet, in blocks
	queue: z.array(Job) // the current job first
});
export type RobotSave = z.infer<typeof RobotSave>;

/** A job of the build that ✋ left half done, and whose it was. */
export const Halted = z.object({ robot: RobotId, job: Job });
export type Halted = z.infer<typeof Halted>;

/** A hidden chest. `id` is the catalogue object inside: it stays locked until the chest is opened. */
export const Treasure = z.object({ id: z.string(), at: Vec3, found: z.boolean() });
export type Treasure = z.infer<typeof Treasure>;

/** The animals that jam has covered in the adventure (sim/quest/). A bear is inside the king. The owl lives on the second island (sim/voyage/). */
export const FriendKind = z.enum([
	'cat',
	'pig',
	'bunny',
	'fox',
	'hedgehog',
	'penguin',
	'bear',
	'owl'
]);
export type FriendKind = z.infer<typeof FriendKind>;
/** What the adventures have brought to the island. It belongs to everybody who plays there. */
export const Album = z.object({
	friends: z.array(FriendKind).default([]), // washed clean: they live on the island
	stars: int.min(0).default(0), // found so far. They open the hats
	rounds: int.min(0).default(0), // how many times the king has been washed
	things: z.array(z.string()).default([]) // task 051: objects found on the second island (sim/voyage/)
});
export type Album = z.infer<typeof Album>;

/** What has been built and dug on the second island (sim/voyage/built.ts): only what differs from the island as it is made. */
export const Isle = z.object({
	blocks: z.string(), // as those of the island, with SAME where nothing has changed
	objects: z.array(ObjectInstance), // new, moved, painted or used
	gone: z.array(z.string()) // the ids of what has been taken away
});
export type Isle = z.infer<typeof Isle>;

/** Somebody who plays on the island. The id is a short word that stays the same, not the random id of a page. */
export const PlayerSave = z.object({
	id: z.string(),
	pos: z.tuple([z.number(), z.number(), z.number()]), // feet, in blocks
	avatar: z.object({ look: int, color: int }),
	hat: int.min(0).default(0) // task 046: one of HATS (sim/quest/hats.ts), or 0 for none
});

/** What an undo entry holds: the exact values from before a change (sim/world.ts). */
export const Change = z.union([
	z.object({ at: Vec3, block: int }),
	z.object({ id: z.string(), obj: ObjectInstance.nullable() })
]);
/** The first player of an island: the child whose island it is. */
export const P1 = 'p1';
/** The undo entry of a robot build still going on, so ↶ after a reload takes the whole build away. */
export const BuildUndo = z.object({
	by: z.string().default(P1), // whose ↶ it is (task 036)
	group: z.string(),
	changes: z.array(Change)
});
export type BuildUndo = z.infer<typeof BuildUndo>;

export const RaceKind = z.enum(['tower', 'carrots', 'chest', 'boat', 'rally']);
export type RaceKind = z.infer<typeof RaceKind>;
/** How one of the races has gone (sim/challenge.ts). */
const Score = z.object({
	won: int.min(0).max(3).default(0), // the most stars won
	losses: int.min(0).default(0), // in a row
	ease: z.tuple([int.min(0), int.min(0), int.min(0)]).default([0, 0, 0]) // how many steps the robot holds back, for each number of stars
});
/** Every race. A save from task 027 has only the tower, without a name. */
export const Challenge = z.preprocess(
	(old) => (old && typeof old === 'object' && 'won' in old ? { tower: old } : old),
	z.object({
		tower: Score.prefault({}),
		carrots: Score.prefault({}),
		chest: Score.prefault({}),
		boat: Score.prefault({}),
		rally: Score.prefault({}),
		tag: Score.prefault({}) // against the robots (sim/tag/). Not a race
	})
);
export type Challenge = z.infer<typeof Challenge>;

export const WorldSaveV2 = z.object({
	version: z.literal(2),
	id: z.string(),
	seed: int.min(0).max(0xffffffff),
	createdAt: z.string(),
	savedAt: z.string(),
	clock: z.object({ day: int.min(1), minute: z.number().min(0).lt(1440) }),
	size: Vec3,
	blocks: z.string(), // base64 of run-length pairs [count, block] (sim/serialize.ts)
	objects: z.array(ObjectInstance),
	players: z.array(PlayerSave).min(1),
	robots: z.array(RobotSave).default([]), // task 010; an older save gets the robots at home
	treasures: z.array(Treasure).default([]), // task 011; an older save gets them hidden (sim/life.ts)
	album: Album.prefault({}), // task 046; an older save has no friends yet
	isle: Isle.nullable().default(null), // task 054; nothing has been built there before
	halted: z.array(Halted).default([]), // task 020; an older save has none
	builds: z.array(BuildUndo).default([]), // task 019; an older save has none
	// Task 013: the step of the first five minutes the child is at (sim/onboarding.ts). Null: done.
	intro: z
		.object({ step: z.string(), base: int.min(0), target: z.string().optional() })
		.nullable()
		.default(null),
	challenge: Challenge.optional() // from before task 037: now it is in the child's profile (shared/profile.ts)
});
export type WorldSave = z.infer<typeof WorldSaveV2>;

export const SAVE_VERSION = 2;

type Json = Record<string, unknown>;
/** migrations[n] turns a version n save into version n + 1. */
const migrations: Record<number, (save: Json) => Json> = {
	// Task 034: many players instead of one.
	1: ({ player, ...save }) => ({
		...save,
		version: 2,
		players: [{ ...(player as Json | undefined), id: P1 }]
	})
};

/** Checks a parsed `world.json`, upgrading an older version first. Throws a ZodError if it is not a save. */
export function parseSave(json: unknown): WorldSave {
	let save: Json = z.looseObject({ version: int.min(1).max(SAVE_VERSION) }).parse(json);
	for (let v = save.version as number; v < SAVE_VERSION; v++) save = migrations[v](save);
	return WorldSaveV2.parse(save);
}
