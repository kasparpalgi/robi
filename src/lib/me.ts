import { P1 } from '#lib/shared/save.ts';
import { apply, type Command } from '#lib/sim/commands.ts';
import { playerOf } from '#lib/sim/players.ts';
import type { World } from '#lib/sim/world.ts';

// Which of the world's players this page plays: its commands are theirs, and the camera follows them.

export const me = P1;
export const myPlayer = (world: World) => playerOf(world, me);
/** Runs a command that this page's player gives. */
export const act = (world: World, cmd: Command) => apply(world, cmd, undefined, me);
