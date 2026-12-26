import { fits } from './collide.ts';
import {
	AIR,
	blockAt,
	dayOf,
	index,
	setBlock,
	setObject,
	type Change,
	type UndoEntry,
	type World
} from './world.ts';
import type { Edit } from './rules.ts';

// Who has written where. Every write of a command leaves a mark on its cell or object, with a number of its own.
// ↶ puts a value back only while the mark is still the one of that write, so what another one has changed since
// stays, also when it looks the same. The mark says too whose the thing is, and since when (ask.ts). Not saved.

export interface Mark {
	n: number; // the write, counted from 1
	by: string; // the player who put there what is there. '': nobody's (a robot on its own)
	day: number; // the game day they did it
}
export type Where = number | string; // a cell's index, or an object's id

export const whereOf = (c: Change): Where => ('at' in c ? index(...c.at) : c.id);
/** Is the place still as this change left it? */
export const stands = ({ marks }: Pick<World, 'marks'>, c: Change) =>
	(marks.get(whereOf(c))?.n ?? 0) === (c.n ?? 0);

/** Writes for the player `by`, and keeps what was there before. */
export function recorder(world: World, by: string): { edit: Edit; before: Change[] } {
	const before: Change[] = [];
	/** Returns the number of the write and the mark it replaces. */
	const stamp = (where: Where, still: boolean) => {
		const was = world.marks.get(where) ?? null;
		const n = ++world.writes;
		// What is moved or painted is still the one's who put it there.
		const mine = { by, day: dayOf(world) };
		world.marks.set(where, { n, ...(still ? { by: was?.by ?? '', day: was?.day ?? 0 } : mine) });
		return { was, n };
	};
	const edit: Edit = {
		block(at, block) {
			before.push({ at, block: blockAt(world, ...at), ...stamp(index(...at), false) });
			setBlock(world, at, block);
		},
		object(id, obj) {
			const had = world.objects.get(id) ?? null;
			before.push({ id, obj: had, ...stamp(id, Boolean(had && obj)) });
			setObject(world, id, obj);
		}
	};
	return { edit, before };
}

/**
 * Undo or redo of an entry: puts back what still stands as it left it. Returns the way back again, which never
 * takes away what it has just brought back for somebody else: removing that is asked for anew (ask.ts).
 */
export function restore(world: World, { by, changes }: UndoEntry): Change[] {
	const back: Change[] = [];
	for (const c of changes.toReversed()) {
		if (!stands(world, c)) continue; // another has changed it since
		const where = whereOf(c);
		const left = { was: world.marks.get(where) ?? null, n: c.was?.n ?? 0 };
		const theirs = Boolean(c.was?.by) && c.was!.by !== by;
		if ('at' in c) {
			const block = blockAt(world, ...c.at);
			if (!(theirs && block === AIR && c.block !== AIR)) back.push({ at: c.at, block, ...left });
			setBlock(world, c.at, c.block);
		} else {
			const obj = world.objects.get(c.id) ?? null;
			if (!(theirs && !obj && c.obj)) back.push({ id: c.id, obj, ...left });
			// A car that has been driven since stays where it is, unless its old place is free and nobody sits in it.
			const stays = obj && c.obj && (world.trips.some((t) => t.id === c.id) || !fits(world, c.obj));
			setObject(world, c.id, stays ? { ...c.obj!, at: obj.at, rot: obj.rot } : c.obj);
		}
		if (c.was) world.marks.set(where, c.was);
		else world.marks.delete(where);
	}
	return back;
}
