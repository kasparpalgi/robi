import { hasCompany, wayTo } from '../drive/seats.ts';
import { cellOf } from '../path.ts';
import { playerOf } from '../players.ts';
import { endRide } from '../ride.ts';
import type { Reason } from '../commands.ts';
import type { Player, World } from '../world.ts';
import { hypot } from '../hypot.ts';

// Washing with the water blaster: one tap on what is covered in jam, or on 💦 for whatever is nearest. The avatar runs
// there by itself and squirts until it is clean. Who runs with the keys squirts all the way, as long as it is near.
// In a car (drive/) the one beside has a hose: twice the water, on whatever the driver brings it to.

export interface Wash {
	id: string; // an animal, 'king' or another player
	on: boolean; // the water flows
	tries: number; // ways walked to it
}

type Point = [number, number, number];
/** Something covered in jam. `squirt`: some water on it. */
export interface Dirty {
	id: string;
	pos: Point;
	squirt(): boolean; // true when that made it clean
}

export const KING = 'king';
export const REACH = 5.5; // blocks
const FAR = 12; // where nobody can get any closer, the water flies further
const EVERY = 5; // ticks from one squirt to the next
const HOSE = 2; // squirts at a time
const RINSE = 30; // ticks of a player's jam that go with one squirt

/** All that the player `by` could wash now. A friend covered in jam is washed too, but nobody washes itself. */
export function dirtyFor(world: World, by: string): Dirty[] {
	const { quest } = world;
	if (!quest) return [];
	const { king } = quest;
	const less = (one: { jam: number }, by = 1) => (one.jam = Math.max(0, one.jam - by)) === 0;
	return [
		...quest.animals
			.filter((a) => a.jam > 0)
			.map((a) => ({ id: a.id, pos: a.pos, squirt: () => less(a) })),
		...(king && king.jam > 0 ? [{ id: KING, pos: king.pos, squirt: () => less(king) }] : []),
		...[...world.players]
			.filter(([id, p]) => id !== by && p.jam > 0)
			.map(([id, p]) => ({ id, pos: p.pos, squirt: () => less(p, RINSE) }))
	];
}

const apart = (a: readonly number[], b: readonly number[]) => hypot(a[0] - b[0], a[2] - b[2]);

/**
 * What 💦 is for: the nearest, but first what no other player is washing already, so that two of them spread out.
 * Two in one car stay together: else the driver would turn back and forth, away from what the one beside aims at.
 */
export function nearestDirty(world: World, by: string): Dirty | undefined {
	const { pos, seat } = playerOf(world, by);
	const others = [...world.players].filter(
		([id, p]) => id !== by && !(seat && p.seat?.in === seat.in)
	);
	const taken = (d: Dirty) => Number(others.some(([, p]) => p.wash?.id === d.id));
	return dirtyFor(world, by).toSorted(
		(a, b) => taken(a) - taken(b) || apart(a.pos, pos) - apart(b.pos, pos)
	)[0];
}

/** The player `by` begins to wash something, or (without an `id`) what is nearest. */
export function startWash(world: World, by: string, id?: string): Reason | null {
	if (!world.quest) return 'noQuest';
	const p = playerOf(world, by);
	if (p.jam) return 'jammed';
	const dirty = id ? dirtyFor(world, by).find((d) => d.id === id) : nearestDirty(world, by);
	if (!dirty) return 'clean';
	if (hasCompany(world, p)) {
		walkNear(world, p, dirty.pos); // the one beside washes
		return null;
	}
	endRide(p);
	p.path = [];
	p.wash = { id: dirty.id, on: false, tries: 0 };
	return null;
}

/** One tick of a player's washing. Returns what has become clean. */
export function tickWash(world: World, by: string, p: Player, now: number): Dirty | null {
	const { wash } = p;
	if (!wash) return null;
	if (p.seat && !p.seat.wheel) return hose(world, by, p, now);
	const dirty = p.jam ? undefined : dirtyFor(world, by).find((d) => d.id === wash.id);
	if (!dirty) {
		p.wash = null;
		return null;
	}
	const away = apart(dirty.pos, p.pos);
	const steers = Boolean(p.steer.x || p.steer.z);
	wash.on = !p.away && !p.ride && away <= (wash.tries > 1 ? FAR : REACH);
	if (wash.on) {
		if (!steers) p.path = [];
		if (now % EVERY) return null;
		world.events.push({ t: 'squirt', by });
		if (!dirty.squirt()) return null;
		p.wash = null;
		return dirty;
	}
	if (steers || p.ride || p.away || p.path.length) return null;
	if (wash.tries++ > 3)
		p.wash = null; // no way there
	else walkNear(world, p, dirty.pos);
	return null;
}

/** From the seat beside the driver: on the nearest, and after that on the next one, until nothing is left. */
function hose(world: World, by: string, p: Player, now: number): Dirty | null {
	const dirty = p.jam ? undefined : nearestDirty(world, by);
	p.wash = dirty
		? { id: dirty.id, on: !p.away && apart(dirty.pos, p.pos) <= REACH, tries: 0 }
		: null;
	if (!dirty || !p.wash!.on || now % EVERY) return null;
	world.events.push({ t: 'squirt', by });
	return Array.from({ length: HOSE }).some(() => dirty.squirt()) ? dirty : null;
}

function walkNear(world: World, p: Player, to: Point) {
	p.path = wayTo(world, p, cellOf(to));
	p.target = p.path.at(-1) ?? null;
}
