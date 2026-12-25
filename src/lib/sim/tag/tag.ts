import type { Vec3 } from '#lib/shared/save.ts';
import { stand, type Before } from '../aside.ts';
import type { Command, Reason } from '../commands.ts';
import { ALWAYS, goOn, pause } from '../laid.ts';
import { inside, placeField } from '../match/field.ts';
import { SECOND, hop } from '../match/places.ts';
import { here } from '../match/team.ts';
import { playerOf, stillLeads } from '../players.ts';
import type { Player, World } from '../world.ts';
import { layGarden, spotOf } from './garden.ts';
import { apart, bodyOf, nearest, runRobots, wayTo } from './run.ts';

// "Kull": tag with jam. One is in a coat of jam and chases the others, and who is touched gets it on and chases too. The
// last clean one has won, and is the first in jam when it is played again. Everybody on the island plays, and all the
// robots. It is laid over the shared island as football is (laid.ts), so every page agrees on who is caught.

export interface Mate {
	id: string; // of a player, or a robot
	jam: boolean; // it chases
	rest: number; // ticks that it still giggles, or waits, and catches nobody
	after: string | null; // whom a player runs after by itself (the command `chase`)
}
export interface Tag {
	step: 'count' | 'play' | 'over';
	by: string; // who began it
	wait: number; // ticks in this step
	time: number; // and in all
	at: Vec3; // the corner of the field (match/field.ts)
	pace: number; // how fast the robots run, in blocks a second
	mates: Mate[]; // who plays
	first: string; // who began in jam
	next: string; // and who will the next time
	before: Before; // the island without it
}

const COUNT = 3 * SECOND;
const LONGEST = 90 * SECOND; // then all who are still clean have won
const PARTY = 9 * SECOND;
const GIGGLE = 2 * SECOND; // who is caught
const AHEAD = 1.5 * SECOND; // a robot in jam lets the others run first
const TOUCH = 0.9; // blocks

const DURING = new Set<Command['t']>([...ALWAYS, 'chase', 'startTag', 'leaveTag']);
export const inTag = ({ t }: Command) => DURING.has(t);

/** Is a player or a robot in a coat of jam? */
export const inJam = ({ tag }: World, id: string) =>
	tag?.mates.some((m) => m.id === id && m.jam) ?? false;
const clean = ({ mates }: Tag) => mates.filter((m) => !m.jam);
const newMate = (id: string): Mate => ({ id, jam: false, rest: 0, after: null });

export function startTag(world: World, by: string, pace: number): Reason | null {
	if (world.intro) return 'notYet';
	if (world.tag && world.tag.step !== 'over') return 'playing';
	const wished = world.tag?.next;
	endTag(world);
	const before = pause(world);
	const at = placeField(world, playerOf(world, by).pos);
	layGarden(world, at);
	const mates = [...here(world), ...world.robots.map((r) => r.id)].map(newMate);
	const first = mates.find((m) => m.id === wished) ?? mates.find((m) => m.id === by) ?? mates[0];
	first.jam = true;
	const start = { step: 'count', by, wait: 0, time: 0 } as const;
	world.tag = { ...start, at, pace, mates, first: first.id, next: first.id, before };
	for (const m of mates) {
		if (!m.jam) put(world, m.id, spotOf(at, 1 + clean(world.tag).indexOf(m)));
		else {
			put(world, m.id, spotOf(at, 0));
			if (!world.players.has(m.id)) m.rest = AHEAD;
		}
	}
	return null;
}

function put(world: World, id: string, pos: Player['pos']) {
	const p = world.players.get(id);
	if (p) {
		stand(p);
		p.vy = 0;
	}
	bodyOf(world, id)!.pos = pos;
}

/** A tap on somebody clean, or 🫐 for the nearest: the player in jam runs after them. */
export function startChase(world: World, by: string, id?: string): Reason | null {
	const { tag } = world;
	const mate = tag?.mates.find((m) => m.id === by);
	if (!tag || !mate?.jam) return 'notPlaying';
	const to = clean(tag).find((m) => m.id === id) ?? nearest(world, by, clean(tag));
	if (!to) return 'clean';
	mate.after = to.id;
	playerOf(world, by).target = null;
	return null;
}
/** It walks somewhere else instead. */
export function stopChase(world: World, by: string) {
	const mate = world.tag?.mates.find((m) => m.id === by);
	if (mate) mate.after = null;
}

/** Once a tick. `walk` moves a player (tick.ts). */
export function tickTag(world: World, walk: (p: Player) => void) {
	const tag = world.tag!;
	tag.time++;
	comeAndGo(world, tag);
	if (tag.step === 'count') {
		if (tag.wait % SECOND === 0)
			world.events.push({ t: 'raceCount', left: (COUNT - tag.wait) / SECOND });
		for (const id of here(world)) stand(playerOf(world, id));
		if (tag.wait++ < COUNT) return;
		tag.step = 'play';
		tag.wait = 0;
	}
	tag.wait++;
	if (tag.step === 'over' && tag.wait > PARTY) return endTag(world);
	for (const m of tag.mates) {
		const giggles = tag.step === 'over' || (m.rest > 0 && m.jam && m.id !== tag.first);
		if (giggles) hop(world, m.id, tag.wait, tag.at[1]);
		const p = world.players.get(m.id);
		if (p) runPlayer(world, tag, m, p, walk);
	}
	if (tag.step === 'over') return;
	runRobots(world, tag);
	touch(world, tag);
	if (clean(tag).length <= 1 || tag.wait > LONGEST) finish(world, tag);
}

function runPlayer(world: World, tag: Tag, m: Mate, p: Player, walk: (p: Player) => void) {
	const held = p.steer;
	if (tag.step === 'play' && m.rest) {
		p.path = [];
		p.steer = { x: 0, z: 0, jump: m.jam }; // it only hops, and then goes on as the keys are held
	} else if (tag.step === 'play') {
		p.steer = { ...held, jump: false }; // nobody gets on a hedge
		if (held.x || held.z) m.after = null;
	}
	if (m.after && (tag.wait % 5 === 0 || !p.path.length)) {
		const to = clean(tag).find((c) => c.id === m.after) ?? nearest(world, m.id, clean(tag));
		m.after = to?.id ?? null;
		p.path = to ? wayTo(world, tag, p.pos, bodyOf(world, to.id)!.pos) : [];
	}
	walk(p);
	p.pos = inside(tag.at, p.pos);
	p.steer = { ...held, jump: false };
}

/** Who is touched by somebody in jam gets it on. */
function touch(world: World, tag: Tag) {
	for (const m of tag.mates) if (m.rest) m.rest--;
	for (const m of tag.mates) {
		if (!m.jam || m.rest) continue;
		const pos = bodyOf(world, m.id)!.pos;
		const it = nearest(world, m.id, clean(tag));
		if (!it || clean(tag).length <= 1) return;
		const { pos: at } = bodyOf(world, it.id)!;
		if (apart(at, pos) > TOUCH) continue;
		Object.assign(it, { jam: true, rest: GIGGLE, after: null });
		m.rest = GIGGLE / 2;
		m.after = null;
		world.events.push({ t: 'caught', id: it.id, by: m.id, at: [...at] });
	}
}

function finish(world: World, tag: Tag) {
	const left = clean(tag);
	const won = left.map((m) => m.id);
	if (left.length <= 1) won.push(tag.first); // it has got jam on all the others
	tag.next = left[0]?.id ?? tag.first;
	tag.step = 'over';
	tag.wait = 0;
	for (const m of tag.mates) m.after = null;
	for (const id of here(world)) stand(playerOf(world, id));
	for (const r of world.robots) Object.assign(r, { path: [], aim: null });
	world.events.push({ t: 'tagWon', won });
}

/** Somebody has come to the island, or gone. When nobody is left in jam, a robot gets it on. */
function comeAndGo(world: World, tag: Tag) {
	const now = here(world);
	const isHere = (id: string) => now.includes(id) || world.robots.some((r) => r.id === id);
	tag.mates = tag.mates.filter((m) => isHere(m.id));
	for (const id of now) {
		if (tag.mates.some((m) => m.id === id)) continue;
		tag.mates.push(newMate(id));
		put(world, id, spotOf(tag.at, tag.mates.length));
	}
	if (tag.step === 'over' || tag.mates.some((m) => m.jam)) return;
	const robot = tag.mates.find((m) => !now.includes(m.id)) ?? tag.mates[0];
	Object.assign(robot, { jam: true, rest: AHEAD });
	tag.first = robot.id;
}

/** It is over, or somebody has stopped it. */
export function endTag(world: World) {
	if (!world.tag) return;
	goOn(world, world.tag.before);
	world.tag = null;
	world.events.push({ t: 'tagOver' });
}

/** ✖: only who began it may stop it while they are there, so that nobody spoils it for the others. */
export function leaveTag(world: World, by: string): Reason | null {
	if (!world.tag) return 'notPlaying';
	if (!stillLeads(world, world.tag.by, by)) return 'notYours';
	endTag(world);
	return null;
}
