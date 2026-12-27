import { z } from 'zod';
import { Garage, RoadKind, Run } from './garage.ts';
import { Challenge, RaceKind } from './save.ts';

// Who plays (doc/plan/10-together.md, rows 6 and 7): one record for each child in `data/profiles.json`. A face, a
// colour and a name if the parent has given one, but no age. What is learnt to read is in `data/learning.json`, by the same id.

const look = z.int().min(0).max(5);
const color = z.int().min(0).max(7);
export const RaceLevel = z.int().min(0).max(2); // the 🏆 races: ⭐, ⭐⭐ or ⭐⭐⭐ (sim/challenge.ts)

/** What the parent calls a child at /vanem, '' for nothing. It is only shown: never given to the AI, a guest or the save. */
export const Name = z
	.string()
	.trim()
	.regex(/^[\p{L}\p{N} -]{0,12}$/u);

export const Face = z.object({ look, color });

/** The child who was there before there were profiles. */
export const FIRST = 'k1';

export const Profile = z.object({
	id: z.string().regex(/^k\d{1,4}$/),
	look: look.default(0),
	color: color.default(0),
	name: Name.default(''),
	session: z
		.object({
			minutes: z.int().min(1).max(120).default(15),
			perDayMinutes: z.int().min(1).max(600).default(60),
			extraToday: z.int().min(0).max(600).default(0)
		})
		.prefault({}),
	usage: z
		.object({ date: z.string().default(''), seconds: z.number().min(0).default(0) })
		.prefault({}),
	reading: z.boolean().default(false), // learning to read: big capitals, and a word is spelled out under the mouse
	maker: z.boolean().default(false), // 🛠️: may ask for changes to the game itself (server/maker.ts). For an older child
	raceLevel: RaceLevel.default(0),
	challenge: Challenge.prefault({}), // the stars and losses of the races, and of tag
	garage: Garage.prefault({}) // the car and the road of the rally, and the best runs
});
export type Profile = z.infer<typeof Profile>;

/** Seconds of play left now: the session, or what is left of today, whichever is less. */
export function secondsLeft(p: Pick<Profile, 'session' | 'usage'>, playedThisSession = 0) {
	const day = (p.session.perDayMinutes + p.session.extraToday) * 60 - p.usage.seconds;
	return Math.max(0, Math.min(p.session.minutes * 60 - playedThisSession, day));
}

/** What the game needs to know about a child. */
export const childOf = (p: Profile) => {
	const { id, look, color, name, reading, maker, raceLevel, challenge, garage } = p;
	const left = secondsLeft(p);
	return { id, look, color, name, reading, maker, raceLevel, challenge, garage, left };
};
export type Child = ReturnType<typeof childOf>;

/** What the game tells about the child who plays: the seconds since the last report, a race against a robot, a rally it has won, what it has chosen in the garage, a new face. */
export const News = z.object({
	who: z.string().default(FIRST),
	seconds: z.number().min(0).max(120).optional(),
	raced: z
		.object({ kind: RaceKind.or(z.literal('tag')), level: RaceLevel, won: z.boolean() })
		.optional(),
	ran: z.object({ road: RoadKind, level: RaceLevel, run: Run }).optional(),
	garage: Garage.pick({ car: true, road: true, ghost: true }).optional(),
	face: Face.optional()
});
export type News = Omit<z.infer<typeof News>, 'who'>;
