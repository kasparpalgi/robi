import { aiStateOf } from '#lib/shared/ai-state.ts';
import { parseSave, SAVE_VERSION, type WorldSave } from '#lib/shared/save.ts';
import { aside, laid } from './aside.ts';
import { decodeBlocks, encodeBlocks } from './blocks.ts';
import { without } from './laid.ts';
import { stands } from './marks.ts';
import { isStep } from './onboarding.ts';
import { newPlayer } from './players.ts';
import { parseTask } from './robots/validate.ts';
import { robotOf, spawnRobots } from './robots/walk.ts';
import { clockOf, timeOf } from './tick.ts';
import { checkIsle, packIsle } from './voyage/built.ts';
import { SIZE, emptyWorld, type Change, type World } from './world.ts';

// World ⇄ WorldSave. The undo history is not saved, except the entries of robot builds still going on or left half done.

/** The undo groups of the jobs still going on, or left half done. */
const liveGroups = ({ robots, halted }: World) =>
	new Set(
		[...robots.flatMap((r) => r.queue), ...halted.map((h) => h.job)].map((j) => j.buildId ?? j.id)
	);

/** The marks are not saved, so what another one has changed since is left out of a saved build. */
const still = (world: Pick<World, 'marks'>, changes: Change[]) =>
	changes.filter((c) => stands(world, c)).map(({ n: _n, was: _was, ...c }) => structuredClone(c));

export function toSave(world: World, savedAt: string): WorldSave {
	const over = laid(world)?.before;
	const before = over ? without(world, over) : aside(world)?.before;
	const { blocks, objects, players, robots } = before ?? world; // the island, never the race on it
	const live = liveGroups(world);
	const { undo, marks } = world.voyage?.past ?? world; // those of home, also on the second island
	return {
		version: SAVE_VERSION,
		id: world.id,
		seed: world.seed,
		createdAt: world.createdAt,
		savedAt,
		clock: clockOf(world.time),
		size: [...SIZE],
		blocks: encodeBlocks(blocks),
		objects: [...objects.values()].sort((a, b) => (a.id < b.id ? -1 : 1)),
		players: [...players].map(([id, { pos, avatar, hat }]) => ({
			id,
			pos: [...pos],
			avatar: { ...avatar },
			hat
		})),
		robots: robots.map((r) => ({
			id: r.id,
			pos: [...r.pos],
			queue: r.queue.map((j) => ({ ...j }))
		})),
		halted: structuredClone(world.halted),
		builds: undo.flatMap(({ by, group, changes }) =>
			group && live.has(group) ? [{ by, group, changes: still({ marks }, changes) }] : []
		),
		treasures: world.treasures.map((t) => ({ ...t })),
		album: structuredClone(world.album),
		isle: world.voyage ? packIsle(world) : world.isle,
		intro: world.intro && {
			step: world.intro.step,
			base: world.intro.base,
			...(world.intro.target && { target: world.intro.target })
		}
	};
}

/** A world from a parsed `world.json` (with the robots' memory as `ai`, if any), after any migrations. Throws if it is not a valid save. */
export function load(json: unknown): World {
	const save = parseSave(json);
	if (save.size.join() !== SIZE.join()) throw new Error(`world size ${save.size} is not ${SIZE}`);
	const world = emptyWorld(save.seed, save);
	world.blocks = decodeBlocks(save.blocks, world.blocks.length);
	for (const obj of save.objects) world.objects.set(obj.id, obj);
	// A job that no longer makes sense (say, a blueprint that was renamed) is dropped.
	world.robots = save.robots.map((r) =>
		robotOf({ ...r, queue: r.queue.filter((j) => typeof parseTask(j) !== 'string') })
	);
	world.halted = save.halted.filter((h) => typeof parseTask(h.job) !== 'string');
	if (!world.robots.length) spawnRobots(world); // a save from before the robots
	const saved = [...save.robots.flatMap((r) => r.queue), ...save.halted.map((h) => h.job)];
	const jobs = saved.flatMap((j) => [j.id, j.buildId ?? '']);
	const objects = [...save.objects, ...(save.isle?.objects ?? [])];
	const ids = [...objects.map((o) => o.id), ...jobs].map((id) => Number(id.slice(1)));
	world.nextId = Math.max(0, ...ids.filter(Number.isInteger)) + 1;
	const live = liveGroups(world);
	world.undo = save.builds.filter((b) => live.has(b.group)); // ↶ still takes the whole build
	world.treasures = save.treasures;
	world.album = save.album;
	if (save.isle) checkIsle(save.isle);
	world.isle = save.isle;
	if (save.intro && isStep(save.intro.step))
		world.intro = { ...save.intro, wait: 0, entered: false };
	world.ai = aiStateOf((json as { ai?: unknown }).ai);
	world.time = timeOf(save.clock);
	world.players = new Map(
		save.players.map(({ id, pos, avatar, hat }) => [id, { ...newPlayer(pos), avatar, hat }])
	);
	return world;
}

/** A short fingerprint of everything saved. Equal worlds give equal hashes. */
export function hashWorld(world: World): string {
	return fingerprint(JSON.stringify(toSave(world, '')));
}

/** FNV-1a. */
export function fingerprint(text: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
	return (h >>> 0).toString(16).padStart(8, '0');
}
