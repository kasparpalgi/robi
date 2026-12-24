import { P1 } from '#lib/shared/save.ts';
import { apply, type Command, type Result } from '#lib/sim/commands.ts';
import { playerOf } from '#lib/sim/players.ts';
import type { Player, World } from '#lib/sim/world.ts';

// Which of the world's players this page plays: its commands are theirs, and the camera follows them.

export let me = P1;
export const playAs = (id: string) => void (me = id);
export const myPlayer = (world: World) => playerOf(world, me);

export type Done = (result: Result) => void;
type Give = (cmd: Command, done: Done) => void;
let give: Give | null = null;
/** On an island that others play on too, commands go through `to` (lib/shared-island.ts). */
export const giveThrough = (to: Give | null) => void (give = to);

/** Gives a command as this page's player. `done` hears the answer: at once, or on a shared island a moment later. */
export function act(world: World, cmd: Command, done: Done = () => {}) {
	if (give) give(cmd, done);
	else done(apply(world, cmd, undefined, me));
}

let ahead: Player | null = null;
export const showAhead = (p: Player | null) => void (ahead = p);
/** This page's player as it is drawn: on a shared island it walks before the server has answered (lib/ahead.ts). */
export const meDrawn = (world: World) => ahead ?? myPlayer(world);
