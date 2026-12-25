import { P1, type Vec3 } from '#lib/shared/save.ts';
import { islandNow, putBack, stand, type Before } from '../aside.ts';
import type { Command, Reason } from '../commands.ts';
import { besideFirst } from '../company.ts';
import { playerOf, stillLeads } from '../players.ts';
import { endRide } from '../ride.ts';
import { drop } from '../robots/orders.ts';
import { say } from '../robots/speak.ts';
import type { Player, World } from '../world.ts';
import { newBall, roll, type Ball } from './ball.ts';
import { inside, layField, placeField } from './field.ts';
import { kickOff, rejoice, SECOND } from './places.ts';
import { play, runRobots } from './play.ts';
import { here, isRobot, teamUp, type Mate, type Side } from './team.ts';

// "Jalgpall": everybody on the island plays football, and the robots take the free places. The first side with three goals
// has won, and then both cheer. No clock. It is part of the shared island, so on every page the ball is in the same place
// (lib/shared-island.ts). The rest of the island waits meanwhile, and afterwards it is exactly as it was.

export interface Match {
	step: 'count' | 'play' | 'goal' | 'over';
	by: string; // who began it
	wait: number; // ticks in this step
	time: number; // and in all
	at: Vec3; // the corner of the field (field.ts)
	ball: Ball;
	mates: Mate[]; // who plays
	goals: [number, number];
	last: Side; // who has the last goal
	before: Before; // the island without it
}

const COUNT = 3 * SECOND;
const JOY = 2.5 * SECOND; // after a goal
const PARTY = 9 * SECOND; // after the last one
export const WINS = 3; // goals

/** The commands that work during a match. The others would change the island. */
const DURING = new Set<Command['t']>([
	...(['walkTo', 'steer', 'kick', 'startMatch', 'leaveMatch', 'chooseAvatar', 'wear'] as const),
	...(['join', 'away', 'part', 'bedtime'] as const)
]);
export const inMatch = ({ t }: Command) => DURING.has(t);

export function startMatch(world: World, by: string): Reason | null {
	if (world.intro) return 'notYet';
	if (world.match && world.match.step !== 'over') return 'playing';
	endMatch(world);
	for (const p of world.players.values()) {
		endRide(p);
		stand(p);
	}
	const before = islandNow(world);
	const at = placeField(world, playerOf(world, by).pos);
	const goals: Match['goals'] = [0, 0];
	const mates = teamUp(world, { mates: [], goals });
	for (const r of world.robots) drop(r);
	layField(world, at);
	const start = { step: 'count', by, wait: 0, time: 0 } as const;
	world.match = { ...start, at, ball: newBall(at), mates, goals, last: 0, before };
	kickOff(world, world.match);
	const kopp = world.robots.find((r) => r.id === 'kopp');
	if (kopp) say(world, kopp, 'ballStart');
	return null;
}

/** A tap on the ball, or ⚽: the player runs to it and kicks it at the other side's goal. */
export function startKick(world: World, by: string): Reason | null {
	const mate = world.match?.mates.find((m) => m.id === by);
	if (!mate) return 'notPlaying';
	mate.runs = true;
	playerOf(world, by).target = null;
	return null;
}
/** It walks somewhere else instead. */
export function stopKick(world: World, by: string) {
	const mate = world.match?.mates.find((m) => m.id === by);
	if (mate) mate.runs = false;
}

/** Once a tick. `walk` moves a player (tick.ts). */
export function tickMatch(world: World, walk: (p: Player) => void) {
	const match = world.match!;
	match.time++;
	const now = here(world);
	if (now.join() !== match.mates.flatMap((m) => (isRobot(m.id) ? [] : [m.id])).join())
		match.mates = teamUp(world, match); // somebody has come or gone
	if (match.step === 'count') {
		if (match.wait % SECOND === 0)
			world.events.push({ t: 'raceCount', left: (COUNT - match.wait) / SECOND });
		for (const id of now) stand(playerOf(world, id));
		if (match.wait++ < COUNT) return;
		go(match, 'play');
	}
	match.wait++;
	if (match.step === 'play') return playOn(world, match, walk);
	if (match.wait > (match.step === 'over' ? PARTY : JOY)) {
		if (match.step === 'over') return endMatch(world);
		kickOff(world, match);
		return go(match, 'play');
	}
	rejoice(world, match);
	roll(match.ball, match.at);
	for (const id of now) moved(match, playerOf(world, id), walk);
}

function go(match: Match, step: Match['step']) {
	match.step = step;
	match.wait = 0;
}

/** Walks a tick, on the field. Returns how far it came. */
function moved({ at }: Match, p: Player, walk: (p: Player) => void): [number, number] {
	const [x, , z] = p.pos;
	walk(p);
	p.pos = inside(at, p.pos);
	return [p.pos[0] - x, p.pos[2] - z];
}

function playOn(world: World, match: Match, walk: (p: Player) => void) {
	const { ball, at } = match;
	// Two who come to the ball at once: now one is the first there, and now the other.
	for (const m of match.time % 2 ? match.mates : match.mates.toReversed()) {
		m.rest = Math.max(0, m.rest - 1);
		if (isRobot(m.id)) continue;
		const p = playerOf(world, m.id);
		if (p.steer.x || p.steer.z) m.runs = false;
		if (m.runs) p.path = [[ball.pos[0] - 0.5, at[1], ball.pos[2] - 0.5]]; // nothing is in the way
		play(world, match, m, p.pos, moved(match, p, walk));
	}
	runRobots(world, match);
	const { hit, goal } = roll(ball, at);
	if (hit) world.events.push({ t: 'ballHit' });
	if (goal === null) return;
	const side: Side = goal ? 0 : 1; // whose point it is
	match.goals[side]++;
	match.last = side;
	const won = match.goals[side] >= WINS;
	go(match, won ? 'over' : 'goal');
	for (const m of match.mates) m.runs = false;
	world.events.push({ t: 'goal', side, won });
	const kopp = world.robots.find((r) => r.id === 'kopp');
	if (kopp) say(world, kopp, won ? 'ballOver' : 'ballGoal');
}

/** The island as it is without the match. Who has come meanwhile stands where the first player stood. */
export function withoutMatch(world: World, { before }: Match): Before {
	const { pos } = before.players.get(P1)!;
	const players = new Map(
		[...world.players].map(([id, { away, avatar, hat, ...now }]) => {
			const then = before.players.get(id) ?? { ...now, pos: [...pos] as Player['pos'] };
			return [id, { ...then, away, avatar, hat }];
		})
	);
	return { ...before, players };
}

/** It is over, or somebody has stopped it. */
export function endMatch(world: World) {
	const { match } = world;
	if (!match) return;
	const { players } = match.before;
	putBack(world, withoutMatch(world, match));
	world.match = null;
	for (const [id, p] of world.players) if (!players.has(id)) p.pos = besideFirst(world);
	world.events.push({ t: 'matchOver' });
}

/** ✖: only who began it may stop it while they are there, so that nobody spoils it for the others. */
export function leaveMatch(world: World, by: string): Reason | null {
	if (!world.match) return 'notPlaying';
	if (!stillLeads(world, world.match.by, by)) return 'notYours';
	endMatch(world);
	return null;
}
