import { z } from 'zod';
import { RaceKind } from './save.ts';

// What two computers with the game open tell each other, through the server (server/together.ts): who races
// whom, and where the other one runs. Nothing to read or write to each other: there is no chat.

const count = z.int().min(0).max(10);
const Runner = z.object({
	look: z.int().min(0).max(5),
	color: z.int().min(0).max(7),
	level: z.int().min(0).max(2),
	goal: count.min(1)
});
export type Runner = z.infer<typeof Runner>;

/** A place in the runner's own lane, from the corner of the course: the islands of the two differ. */
const at = z.tuple([
	z.number().min(-2).max(20),
	z.number().min(-2).max(20),
	z.number().min(-2).max(20)
]);
const At = z.object({ t: z.literal('at'), at, has: z.boolean(), done: count });

/** From a page to the server. */
export const Say = z.discriminatedUnion('t', [
	z.object({ t: z.literal('here') }), // every few seconds: this page is still open
	z.object({ t: z.literal('bye') }),
	z.object({ t: z.literal('invite'), kind: RaceKind, runner: Runner }), // and a yes to somebody else's
	z.object({ t: z.literal('leave') }), // the invitation, or the race
	At
]);
export type Say = z.infer<typeof Say>;

/** From the server to a page. */
export type Hear =
	| { t: 'role'; visitor: boolean; same: boolean } // `same`: nobody else has had the island in between
	| { t: 'others'; count: number } // how many other pages are open
	| { t: 'invited'; kind: RaceKind; runner: Runner }
	| { t: 'uninvited' }
	| { t: 'start'; kind: RaceKind; me: Runner; friend: Runner }
	| z.infer<typeof At>
	| { t: 'won'; lane: 0 | 1 } // 0: the one who hears it
	| { t: 'left' }; // the other one has gone, or said no
