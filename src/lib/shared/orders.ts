import { z } from 'zod';
import type { Command } from '#lib/sim/commands.ts';
import { Capability, RobotId, Rot, Size, Vec3 } from './save.ts';

// The commands of the players of one island, as they go through the server, which puts them in one order
// (server/turns.ts). The schema is only the shape of a command: the rules are in the simulation.

const int = z.int();
const look = int.min(0).max(5);
const color = int.min(0).max(7);
const id = z.string().max(40);
const Colors = z.array(int).max(12);

/** What a page may ask for. Races are run on the page of the one who runs. */
const Asked = z.discriminatedUnion('t', [
	z.object({ t: z.literal('placeBlock'), at: Vec3, block: int }),
	z.object({ t: z.literal('removeBlock'), at: Vec3 }),
	z.object({
		t: z.literal('placeObject'),
		def: id,
		at: Vec3,
		rot: Rot,
		size: Size,
		colors: Colors
	}),
	z.object({
		t: z.literal('editObject'),
		id,
		patch: z.object({ at: Vec3, rot: Rot, size: Size, colors: Colors }).partial()
	}),
	z.object({ t: z.literal('removeObject'), id }),
	z.object({ t: z.literal('tapObject'), id }),
	z.object({ t: z.literal('sit'), id }),
	z.object({ t: z.literal('getOut') }),
	z.object({ t: z.literal('walkTo'), at: Vec3 }),
	z.object({ t: z.literal('steer'), x: z.number(), z: z.number(), jump: z.boolean() }),
	z.object({
		t: z.literal('assignTask'),
		robot: id,
		task: z.object({ cap: Capability, args: z.record(z.string(), z.unknown()) })
	}),
	z.object({
		t: z.literal('startRow'),
		robot: RobotId,
		cards: z
			.array(
				z.object({
					job: z.string().max(20),
					thing: id.nullable(),
					when: z.enum(['night', 'thirsty', 'hen']).nullable()
				})
			)
			.max(5),
		near: Vec3
	}),
	z.object({ t: z.literal('stopRobots') }),
	z.object({ t: z.literal('dropLetter'), letter: z.string().max(2), at: Vec3, color: int }),
	z.object({ t: z.literal('chooseAvatar'), look, color }),
	z.object({ t: z.literal('startQuest') }),
	z.object({ t: z.literal('wash'), id: id.optional() }),
	z.object({ t: z.literal('leaveQuest') }),
	z.object({ t: z.literal('wear'), hat: int.min(0).max(20) }),
	z.object({ t: z.literal('startMatch') }),
	z.object({ t: z.literal('kick') }),
	z.object({ t: z.literal('leaveMatch') }),
	z.object({ t: z.literal('startTag'), pace: z.number().min(0).max(4) }),
	z.object({ t: z.literal('chase'), id: id.optional() }),
	z.object({ t: z.literal('leaveTag') }),
	z.object({ t: z.literal('startVoyage') }),
	z.object({ t: z.literal('leaveVoyage') }),
	z.object({ t: z.literal('sled') }),
	z.object({ t: z.literal('pair'), face: z.object({ look, color }).nullable() }),
	z.object({ t: z.literal('answer'), yes: z.boolean() }),
	z.object({ t: z.literal('undo') }),
	z.object({ t: z.literal('redo') })
]) as unknown as z.ZodType<Command>; // `job` is a word that startRow checks

/** A page's command. `n` counts them, so that one that is sent again is not carried out twice. `mate`: from the second one there. */
export const Ask = z.object({ n: int.min(1), cmd: Asked, mate: z.literal(true).optional() });
export type Ask = z.infer<typeof Ask>;

const FromServer = z.discriminatedUnion('t', [
	z.object({ t: z.literal('join'), look: look.optional(), color: color.optional() }),
	z.object({ t: z.literal('away'), away: z.boolean() }),
	z.object({ t: z.literal('part') })
]);
/** A command in its place, and the player who gave it. */
export const Order = z.object({
	by: z.string().max(8),
	n: int.optional(),
	cmd: Asked.or(FromServer)
});
export type Order = z.infer<typeof Order>;

/** A tenth of a second of the island: first the orders, then so many ticks. `at` is the tick it ends on. */
export const Turn = z.object({ at: int, ticks: int.min(0), orders: z.array(Order) });
export type Turn = z.infer<typeof Turn>;
