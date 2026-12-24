import { P1 } from '#lib/shared/save.ts';
import type { Change, UndoEntry, World } from './world.ts';
import { blockAt, setBlock, setObject } from './world.ts';
import { cancelBuild } from './robots/orders.ts';
import { react } from './robots/reactions.ts';
import { inRace } from './race.ts';
import { perform, type Command, type Edit, type Reason } from './rules.ts';

// Commands are the only way to change the world (doc/plan/03-architecture.md). `apply` runs one
// through the rules and keeps the undo history: each entry holds the exact values from before.

export type { Command, Reason } from './rules.ts';
export type Result = { ok: true; undo: Change[] } | { ok: false; reason: Reason };

export const UNDO_LIMIT = 100;

/**
 * Runs a command. Commands with the same `group` (a robot build's buildId) share one undo entry.
 * `null` is a robot working by itself: ↶ belongs to the child, so it gets no entry.
 * `by` is the player who gives the command.
 */
export function apply(world: World, cmd: Command, group?: string | null, by = P1): Result {
	if (cmd.t !== 'join' && !world.players.has(by)) return { ok: false, reason: 'unknownPlayer' };
	if (world.race && !inRace(world.race, cmd, by)) return { ok: false, reason: 'racing' };
	if (cmd.t === 'undo' || cmd.t === 'redo') return travel(world, cmd.t);
	const { edit, before } = recorder(world);
	const reason = perform(world, cmd, edit, by);
	if (reason) return { ok: false, reason };
	if (before.length && group !== null) remember(world, before, group);
	if (cmd.t === 'placeObject' && group === undefined) react(world, cmd.def, cmd.at);
	return { ok: true, undo: before };
}

/** A build still going on is the newest thing: its entry moves to the top as it grows. */
function remember(world: World, changes: Change[], group?: string) {
	world.redo.length = 0;
	const i = group ? world.undo.findLastIndex((e) => e.group === group) : -1;
	if (i >= 0) {
		const [entry] = world.undo.splice(i, 1);
		entry.changes.push(...changes);
		world.undo.push(entry);
	} else {
		world.undo.push({ group, changes });
		if (world.undo.length > UNDO_LIMIT) world.undo.shift();
	}
}

/** Undo or redo: write an entry's values back and file the values it replaced on the other stack. */
function travel(world: World, way: 'undo' | 'redo'): Result {
	const [from, to] = way === 'undo' ? [world.undo, world.redo] : [world.redo, world.undo];
	const entry = from.pop();
	if (!entry) return { ok: false, reason: way === 'undo' ? 'nothingToUndo' : 'nothingToRedo' };
	if (way === 'undo' && entry.group) cancelBuild(world, entry.group); // and nobody goes on with it
	to.push({ group: entry.group, changes: restore(world, entry) });
	return { ok: true, undo: [] };
}

function restore(world: World, entry: UndoEntry): Change[] {
	const { edit, before } = recorder(world);
	for (const c of entry.changes.toReversed()) {
		if ('at' in c) edit.block(c.at, c.block);
		else edit.object(c.id, c.obj);
	}
	return before;
}

function recorder(world: World): { edit: Edit; before: Change[] } {
	const before: Change[] = [];
	const edit: Edit = {
		block(at, block) {
			before.push({ at, block: blockAt(world, ...at) });
			setBlock(world, at, block);
		},
		object(id, obj) {
			before.push({ id, obj: world.objects.get(id) ?? null });
			setObject(world, id, obj);
		}
	};
	return { edit, before };
}
