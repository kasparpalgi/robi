import { z } from 'zod';
import { HANDS, type Thrown } from './hands.ts';
import { Ask, Turn } from './orders.ts';
import { Car, RoadKind } from './garage.ts';
import { RaceKind } from './save.ts';

// What two computers with the game open tell each other, through the server (server/together.ts): who races
// whom, and where the other one runs, the words of "Loe ja leia", the hands of rock, paper, scissors, and the commands of an island they share (orders.ts). Nothing to read or write to
// each other: there is no chat.

export const WHOLE = 8 * 1024 * 1024; // characters
const look = z.int().min(0).max(5);
const color = z.int().min(0).max(7);
const count = z.int().min(0).max(10);
const goals = z.int().min(0).max(20); // a rally of three laps has 18 gates
const along = z.number().min(-2).max(64); // as long as an island
const Runner = z.object({
	look,
	color,
	level: z.int().min(0).max(2),
	goal: goals.min(1),
	car: Car.prefault({}), // for the rally
	reads: z.string().max(30).nullable() // the letters it can read, for "Loe ja leia" (find.ts). Null: a grown-up
});
export type Runner = z.infer<typeof Runner>;
/** What two can play: a race, "Loe ja leia", or rock, paper, scissors. */
export const Game = RaceKind.or(z.enum(['find', 'hands']));
export type Game = z.infer<typeof Game>;

/** A place in the runner's own lane, from the corner of the course: the islands of the two differ. */
const at = z.tuple([along, along, along]);
const At = z.object({ t: z.literal('at'), at, has: z.boolean(), done: goals });

/** From a page to the server. */
export const Say = z.discriminatedUnion('t', [
	// This page is still open: every few seconds, and 5 times a second on a shared island. `busy`: with a race.
	z.object({
		t: z.literal('here'),
		busy: z.boolean().optional(),
		asks: z.array(Ask).max(200).optional(),
		hash: z.object({ at: z.int(), hash: z.string().max(8) }).optional() // of the whole world after that tick
	}),
	// Comes to an island that somebody plays on, or back to it: it needs the whole world.
	z.object({ t: z.literal('enter'), look: look.optional(), color: color.optional() }),
	// The whole world for the player `to`, and the turns that this page has heard and not run yet.
	z.object({
		t: z.literal('whole'),
		to: z.string().max(8),
		at: z.int(), // the last tick that this page has heard of
		world: z.string().max(WHOLE),
		turns: z.array(Turn)
	}),
	z.object({ t: z.literal('bye') }),
	// And a yes to somebody else's: then the road is theirs.
	z.object({
		t: z.literal('invite'),
		kind: Game,
		runner: Runner,
		road: RoadKind.default('forest')
	}),
	z.object({ t: z.literal('leave') }), // the invitation, the race or the round
	z.object({ t: z.literal('knock'), face: z.object({ look, color }).nullable() }), // a guest asks to play on the island. Null: not any more
	z.object({ t: z.literal('letIn'), n: z.int(), yes: z.boolean() }), // the family's answer to the knock number `n`
	z.object({ t: z.literal('tap'), n: count, def: z.string().max(40) }), // the finder, for the word number `n`
	z.object({ t: z.literal('hand'), n: z.int().min(0), hand: z.enum(HANDS) }), // in the throw number `n`
	At
]);
export type Say = z.infer<typeof Say>;

/** What a page has to do with its island. A visitor (a guest) looks and races, and `joined` plays on it with the one who has it.
 * `playing`: a guest that the child has let in. */
export type Role = 'owner' | 'joined' | 'visitor' | 'playing';
/** The way to the child's island, for a guest: closed, open to a knock, knocked, and in. */
export type Door = 'shut' | 'open' | 'asked' | 'in';
/** A guest who wants to come in. */
export interface Knock {
	n: number;
	look: number;
	color: number;
}
/** From the server, about the island (lib/shared-island.ts). */
export type ToIsland =
	| { t: 'role'; role: Role; me: string } // `me`: the player this page plays
	| { t: 'reload' } // the saved island is another one now
	| { t: 'hold' } // the one who had the island has gone: this page saves it from now on
	| { t: 'give'; to: string; at: number } // the whole world, for the player `to`. The next turn begins at the tick `at`
	| { t: 'whole'; at: number; world: string; turns: Turn[] }
	| ({ t: 'turn' } & Turn)
	| { t: 'alone' }; // nobody else is on the island any more
/** From the server to a page. */
export type Hear =
	| ToIsland
	| { t: 'others'; count: number } // how many other pages are open
	| { t: 'invited'; kind: Game; runner: Runner }
	| { t: 'uninvited' }
	| { t: 'door'; door: Door } // for a guest
	| { t: 'knock'; at: Knock | null } // for the family
	| { t: 'start'; kind: RaceKind; road: RoadKind; me: Runner; friend: Runner }
	| z.infer<typeof At>
	// "Loe ja leia" (server/find.ts). `n`: the words found so far.
	| { t: 'find'; friend: Runner } // it begins
	| { t: 'fewLetters' } // or not yet
	| { t: 'read'; n: number; word: string } // for the one who reads
	| { t: 'seek'; n: number; things: string[] } // for the one who finds
	| { t: 'wrong'; help: { def: string; letter: string } | null } // and what it begins with, after two
	| { t: 'foundAll'; things: string[] }
	// Rock, paper, scissors (shared/hands.ts).
	| { t: 'hands'; friend: Runner } // it begins
	| Thrown // both have chosen
	| { t: 'won'; lane: 0 | 1 } // 0: the one who hears it
	| { t: 'left' }; // the other one has gone, or said no
