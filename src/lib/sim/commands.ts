import { P1 } from '#lib/shared/save.ts';
import { isRemoval, question, stillThere } from './ask.ts';
import { recorder, restore, stands } from './marks.ts';
import type { Change, World } from './world.ts';
import { cancelBuild } from './robots/orders.ts';
import { react } from './robots/reactions.ts';
import { inMatch } from './match/match.ts';
import { inFind } from './find.ts';
import { inRace } from './race.ts';
import { inTag } from './tag/tag.ts';
import { inVoyage } from './voyage/voyage.ts';
import { waysOpen } from './voyage/ways.ts';
import { perform, type Command, type Edit, type Reason, type WorldCommand } from './rules.ts';

// Commands are the only way to change the world (doc/plan/03-architecture.md). `apply` runs one
// through the rules and keeps the undo histories: each entry holds the exact values from before.

export type { Command, Reason } from './rules.ts';
export type Result = { ok: true; undo: Change[] } | { ok: false; reason: Reason };

export const UNDO_LIMIT = 100;

/**
 * Runs a command. Commands with the same `group` (a robot build's buildId) share one undo entry.
 * `null` is a robot working by itself: ↶ belongs to the players, so it gets no entry.
 * `by` is the player who gives the command, or who ordered the robot's job. Each has a history of their own.
 */
export function apply(world: World, cmd: Command, group?: string | null, by = P1): Result {
	// A robot goes on with its job when the one who ordered it has gone.
	if (cmd.t !== 'join' && group === undefined && !world.players.has(by))
		return { ok: false, reason: 'unknownPlayer' };
	if (world.race && !inRace(world.race, cmd, by)) return { ok: false, reason: 'racing' };
	if (world.find && !inFind(world.find, cmd, by)) return { ok: false, reason: 'finding' };
	const waits =
		(world.match && !inMatch(cmd)) ||
		(world.tag && !inTag(cmd)) ||
		(world.voyage && !inVoyage(world.voyage, cmd));
	if (waits) return { ok: false, reason: 'playing' };
	if (world.voyage && BUILDS.has(cmd.t))
		return unlessShut(world, () => carryOut(world, cmd, group, by));
	return carryOut(world, cmd, group, by);
}

/** What changes the blocks and objects. */
const BUILDS = new Set<Command['t']>([
	...(['placeBlock', 'removeBlock', 'placeObject', 'editObject', 'removeObject'] as const),
	...(['undo', 'redo', 'answer'] as const)
]);

/** On the second island: what shuts the last way to a secret place is taken back at once, as if it had not been. */
function unlessShut(world: World, go: () => Result): Result {
	const { objects, marks, undo, redo, ask, nextId } = world;
	const blocks = world.blocks.slice();
	const told = world.events.length;
	world.objects = new Map(objects);
	world.marks = new Map(marks);
	[world.undo, world.redo] = [[...undo], [...redo]];
	const result = go();
	if (result.ok) world.voyage!.wait = 0; // busy: Piilu does not call it away
	if (!result.ok || waysOpen(world)) return result;
	world.blocks.set(blocks);
	world.events.length = told;
	Object.assign(world, { objects, marks, undo, redo, ask, nextId });
	return { ok: false, reason: 'kept' };
}

function carryOut(
	world: World,
	cmd: Command,
	group: string | null | undefined,
	by: string
): Result {
	if (cmd.t === 'undo' || cmd.t === 'redo') return travel(world, cmd.t, by);
	if (cmd.t === 'answer') return answer(world, cmd.yes, by);
	const ask = isRemoval(cmd) ? question(world, cmd, by) : null;
	if (ask) {
		const reason = perform(world, cmd as WorldCommand, DRY, by);
		if (reason) return { ok: false, reason };
		world.ask ??= ask;
		return { ok: false, reason: 'asking' };
	}
	return run(world, cmd, group, by);
}

/** Checks a command without carrying it out: a removal writes only through this. */
const DRY: Edit = { block: () => {}, object: () => {} };

function run(
	world: World,
	cmd: WorldCommand,
	group: string | null | undefined,
	by: string
): Result {
	const { edit, before } = recorder(world, group === null ? '' : by);
	const reason = perform(world, cmd, edit, by);
	if (reason) return { ok: false, reason };
	if (before.length && group !== null) remember(world, before, group, by);
	if (cmd.t === 'placeObject' && group === undefined && !world.voyage)
		react(world, cmd.def, cmd.at);
	return { ok: true, undo: before };
}

/** ✔ or ✖ to the one who asked. ✔ removes it, as their own doing: their ↶ brings it back. */
function answer(world: World, yes: boolean, by: string): Result {
	const { ask } = world;
	if (ask?.to !== by) return { ok: false, reason: 'notAsked' };
	world.ask = null;
	if (yes && stillThere(world, ask)) return run(world, ask.cmd, undefined, ask.from);
	return { ok: true, undo: [] };
}

/** A build still going on is the newest thing: its entry moves to the top as it grows. */
function remember(world: World, changes: Change[], group: string | undefined, by: string) {
	world.redo = world.redo.filter((e) => e.by !== by);
	const i = group ? world.undo.findLastIndex((e) => e.group === group) : -1;
	if (i >= 0) {
		const [entry] = world.undo.splice(i, 1);
		entry.changes.push(...changes);
		world.undo.push(entry);
		return;
	}
	world.undo.push({ by, group, changes });
	const own = world.undo.filter((e) => e.by === by);
	if (own.length > UNDO_LIMIT) world.undo.splice(world.undo.indexOf(own[0]), 1);
}

/**
 * Undo or redo: takes the player's newest entry that still has something of theirs to put back, and files the
 * values it replaced on the other stack. What the others have changed since stays (marks.ts).
 */
function travel(world: World, way: 'undo' | 'redo', by: string): Result {
	const [from, to] = way === 'undo' ? [world.undo, world.redo] : [world.redo, world.undo];
	for (let i = from.length - 1; i >= 0; i--) {
		if (from[i].by !== by) continue;
		const [entry] = from.splice(i, 1);
		if (way === 'undo' && entry.group) cancelBuild(world, entry.group); // and nobody goes on with it
		if (!entry.changes.some((c) => stands(world, c))) continue;
		const changes = restore(world, entry);
		if (changes.length) to.push({ by, group: entry.group, changes });
		return { ok: true, undo: [] };
	}
	return { ok: false, reason: way === 'undo' ? 'nothingToUndo' : 'nothingToRedo' };
}
