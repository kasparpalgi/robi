import { z } from 'zod';

// The world save, `world.json` (doc/plan/05-data-models.md). Each type is z.infer of its schema.
// A later task adds its own fields with `.default(…)`, so an older v1 file still loads. Only a change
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

export const WorldSaveV1 = z.object({
	version: z.literal(1),
	id: z.string(),
	seed: int.min(0).max(0xffffffff),
	createdAt: z.string(),
	savedAt: z.string(),
	clock: z.object({ day: int.min(1), minute: z.number().min(0).lt(1440) }),
	size: Vec3,
	blocks: z.string(), // base64 of run-length pairs [count, block] (sim/serialize.ts)
	objects: z.array(ObjectInstance),
	player: z.object({
		pos: z.tuple([z.number(), z.number(), z.number()]), // feet, in blocks
		avatar: z.object({ look: int, color: int })
	})
});
export type WorldSave = z.infer<typeof WorldSaveV1>;

export const SAVE_VERSION = 1;

type Json = Record<string, unknown>;
/** migrations[n] turns a version n save into version n + 1. Empty until v2 exists. */
const migrations: Record<number, (save: Json) => Json> = {};

/** Checks a parsed `world.json`, upgrading an older version first. Throws a ZodError if it is not a save. */
export function parseSave(json: unknown): WorldSave {
	let save: Json = z.looseObject({ version: int.min(1).max(SAVE_VERSION) }).parse(json);
	for (let v = save.version as number; v < SAVE_VERSION; v++) save = migrations[v](save);
	return WorldSaveV1.parse(save);
}
