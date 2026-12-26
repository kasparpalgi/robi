import { apply, type Command } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { tick } from '../tick.ts';
import { drainEvents, type World } from '../world.ts';
import { SECRETS, type Secret } from './isle.ts';

// For tests: there and back again.

export const START = { t: 'startVoyage' } as const;
export const LEAVE = { t: 'leaveVoyage' } as const;

/** Home, with the robots and the animals about. */
export function island(seed = 2026) {
	const w = createWorld(seed);
	wake(w);
	for (let i = 0; i < 60; i++) tick(w);
	drainEvents(w);
	return w;
}
export const give = (w: World, cmd: Command, by = 'p1') => apply(w, cmd, undefined, by);
/** Ticks until it is so. */
export function until(w: World, done: () => boolean, most = 2000) {
	for (let i = 0; i < most; i++) {
		if (done()) return i;
		tick(w);
	}
	throw new Error(`not after ${most} ticks`);
}
export const landed = (w: World) => until(w, () => w.voyage?.step === 'here');
export const home = (w: World) => until(w, () => w.voyage === null);
/** Ashore on the second island. */
export function there(w = island()) {
	give(w, START);
	landed(w);
	return w;
}
/** Sails home, and there again. */
export function andAgain(w: World) {
	give(w, LEAVE);
	home(w);
	return there(w);
}
/** Walks to a secret place with one tap on it. */
export function find(w: World, place: Secret, by = 'p1') {
	give(w, { t: 'walkTo', at: SECRETS[place] }, by);
	return until(w, () => w.voyage!.found.includes(place));
}
export const events = (w: World, t: string) => drainEvents(w).filter((e) => e.t === t);
