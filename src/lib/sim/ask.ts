import type { Command } from './rules.ts';
import { dayOf, index, type World } from './world.ts';

// Removing what another one has built today asks them first (doc/plan/10-together.md, row 4). One question at a
// time, and no answer in 10 seconds is no. A thing from an earlier day is nobody's.

export const ASK_TICKS = 10 * 20;

export type Removal = Extract<Command, { t: 'removeBlock' | 'removeObject' }>;
export interface Ask {
	from: string; // the player who wants it gone
	to: string; // and whose it is
	cmd: Removal;
	n: number; // the write that put it there: something else there is another question
	ticks: number; // left to answer in
}

export const isRemoval = (cmd: Command): cmd is Removal =>
	cmd.t === 'removeBlock' || cmd.t === 'removeObject';

const markOf = (world: World, cmd: Removal) =>
	world.marks.get(cmd.t === 'removeBlock' ? index(...cmd.at) : cmd.id);

/** The question that this removal by `from` needs, or null when it needs none. */
export function question(world: World, cmd: Removal, from: string): Ask | null {
	const mark = markOf(world, cmd);
	if (!mark || mark.by === from || mark.day !== dayOf(world) || !world.players.has(mark.by))
		return null;
	return { from, to: mark.by, cmd, n: mark.n, ticks: ASK_TICKS };
}

/** Is the thing that was asked about still there? */
export const stillThere = (world: World, { cmd, n }: Ask) => markOf(world, cmd)?.n === n;

export function tickAsk(world: World) {
	if (world.ask && --world.ask.ticks <= 0) world.ask = null;
}
