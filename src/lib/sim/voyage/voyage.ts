import { stand, type Before } from '../aside.ts';
import { animalAt, friendId } from '../animals.ts';
import { tickAsk } from '../ask.ts';
import type { Command, Reason } from '../commands.ts';
import { getOut } from '../drive/seats.ts';
import { tickTrips } from '../drive/trip.ts';
import { grow } from '../farm.ts';
import { hypot } from '../hypot.ts';
import { ALWAYS, goOn, pause } from '../laid.ts';
import { stillLeads } from '../players.ts';
import { comeAlong, type Critter } from '../quest/critters.ts';
import { pickStars, type Star } from '../quest/stars.ts';
import { groundAt } from '../robots/walk.ts';
import { setObject, type Player, type World } from '../world.ts';
import { layIsle, packIsle } from './built.ts';
import { guide, type Guide } from './guide.ts';
import { CHEST, GIFT, LANDING, OPEN_STARS, PLACES, SECRETS, SHIP, type Secret } from './isle.ts';
import { tickSleds } from './sled.ts';
import { helpOut } from './ways.ts';

// "Saladuste saar": everybody on the island goes by ship to a second one (isle.ts), with three secret places. It is laid over the shared
// island as football is (laid.ts), only over all of it, so home waits and is afterwards exactly as it was. Nothing there can
// be lost, and there is no clock. What is found is kept at once, in `world.album`, and what is built
// there in `world.isle` (built.ts). The voyage itself is not saved.

export interface Voyage {
	step: 'out' | 'here' | 'back';
	by: string; // who began it
	wait: number; // ticks in this step
	found: Secret[];
	stars: Star[]; // the first three lie under the bridge
	animals: Critter[]; // the owl, in its tree until somebody finds it
	guide: Guide; // Piilu
	sleds: string[]; // who is on the way up to the sledge (sled.ts)
	before: Before; // home
	past: Pick<World, 'undo' | 'redo' | 'marks' | 'ask'>; // and its ↶, which are not for here
}

const SECOND = 20; // ticks
const SAIL = { out: 6 * SECOND, back: 3.5 * SECOND };
const FAR = 34; // blocks: from there the ship comes into sight
const NEAR = 1.7; // blocks: in a secret place
/** Where everybody stands on the ship's deck, from its middle: the players, and then Kopp, Tilk and Piilu. */
const DECK = [[0, 0.1], [-0.9, -0.2], [0.9, -0.2], [0, -0.7], [-0.9, -1.1], [0.9, -1.1]]; // prettier-ignore
const CREW = [[-0.8, 0.95], [0.8, 0.95], [0, -1.6]]; // prettier-ignore
/** And on the snow beside it, from the landing. */
const SPOTS = [[0, 0], [-2, 0], [2, 0], [0, -2], [-2, -2], [2, -2]]; // prettier-ignore
const CREW_SPOTS = [[-5, 1], [5, 1], [1, -4]]; // prettier-ignore

const DURING = new Set<Command['t']>([...ALWAYS, 'startVoyage', 'leaveVoyage']);
/** Nobody walks off the ship at sea, or builds there. The robots do no work on the second island. */
const ASHORE = new Set<Command['t']>([
	...(['walkTo', 'tapObject', 'sit', 'getOut', 'sled'] as const),
	...(['placeBlock', 'removeBlock', 'placeObject', 'editObject', 'removeObject'] as const),
	...(['undo', 'redo', 'answer'] as const)
]);
export const inVoyage = ({ step }: Voyage, { t }: Command) =>
	ASHORE.has(t) ? step === 'here' : DURING.has(t);

/** How far out at sea the ship is, in blocks. Null when it lies at the beach. */
export function atSea({ step, wait }: Voyage): number | null {
	if (step === 'here') return null;
	const k = Math.min(1, wait / SAIL[step]);
	return FAR * (step === 'out' ? (1 - k) * (1 - k) : k * k);
}

export function startVoyage(world: World, by: string): Reason | null {
	if (world.intro) return 'notYet';
	if (world.voyage) return 'playing';
	const before = pause(world);
	const { undo, redo, marks, ask } = world;
	Object.assign(world, { undo: [], redo: [], marks: new Map(), ask: null });
	layIsle(world);
	grow(world); // what was watered the last time
	const [x, y, z] = SECRETS.bridge;
	const open = OPEN_STARS.map(([sx, sz]) => [sx, groundAt(world, sx, sz), sz] as Star['at']);
	const stars = [[x, y, z - 1], [x, y, z], [x, y, z + 1], ...open] as Star['at'][];
	const owl = animalAt(friendId('owl'), 'owl', SECRETS.tree);
	world.voyage = {
		step: 'out',
		by,
		wait: 0,
		found: [],
		stars: stars.map((at) => ({ at, got: false })),
		animals: [{ ...owl, jam: 0, most: 1, by: '', path: [] }],
		guide: { to: null, there: false },
		sleds: [],
		before,
		past: { undo, redo, marks, ask }
	};
	aboard(world, world.voyage);
	world.events.push({ t: 'voyageStep', step: 'out' });
	return null;
}

/** Everybody on the deck, wherever the ship is. */
function aboard(world: World, voyage: Voyage) {
	const [x, y, z] = [SHIP.at[0] + 1.5, SHIP.at[1] + 1, SHIP.at[2] + 3 + (atSea(voyage) ?? 0)];
	const put = (one: { pos: Player['pos'] }, [dx, dz]: number[]) => (one.pos = [x + dx, y, z + dz]);
	[...world.players.values()].forEach((p, i) => {
		p.path = [];
		p.target = null;
		put(p, DECK[i % DECK.length]);
	});
	world.robots.forEach((r, i) => put(r, CREW[i]));
}

/** Once a tick. `walk` moves a player (tick.ts). */
export function tickVoyage(world: World, walk: (p: Player) => void) {
	const voyage = world.voyage!;
	voyage.wait++;
	if (voyage.step !== 'here') {
		aboard(world, voyage);
		if (voyage.wait < SAIL[voyage.step]) return;
		if (voyage.step === 'back') return endVoyage(world);
		return land(world, voyage);
	}
	tickAsk(world);
	for (const p of world.players.values()) walk(p);
	tickTrips(world);
	tickSleds(world);
	if (voyage.wait % SECOND === 1) helpOut(world); // also right after something was built
	pickStars(world, voyage.stars);
	for (const place of PLACES) if (!voyage.found.includes(place)) look(world, voyage, place);
	guide(world, voyage);
	for (const [i, a] of voyage.animals.entries()) if (a.by) comeAlong(world, voyage, a, i);
}

function land(world: World, voyage: Voyage) {
	voyage.step = 'here';
	voyage.wait = 0;
	setObject(world, SHIP.id, SHIP);
	const put = (one: { pos: Player['pos'] }, [dx, dz]: number[]) => {
		const [x, z] = [LANDING[0] + dx, LANDING[2] + dz];
		one.pos = [x + 0.5, groundAt(world, x, z), z + 0.5];
	};
	[...world.players.values()].forEach((p, i) => put(p, SPOTS[i % SPOTS.length]));
	world.robots.forEach((r, i) => put(r, CREW_SPOTS[i]));
	world.events.push({ t: 'voyageStep', step: 'here' });
}

/** Is somebody in this secret place? Then what is there is theirs, and everybody's at home. */
function look(world: World, voyage: Voyage, place: Secret) {
	const [x, y, z] = SECRETS[place];
	const by = [...world.players].find(
		([, { pos }]) => hypot(pos[0] - x - 0.5, pos[2] - z - 0.5) < NEAR && Math.abs(pos[1] - y) < 2
	)?.[0];
	if (!by) return;
	const { album } = world;
	voyage.found.push(place);
	voyage.wait = 0;
	if (place === 'fall') {
		const chest = world.objects.get(CHEST);
		if (chest) setObject(world, CHEST, { ...chest, state: { on: true } });
		setObject(world, GIFT.id, GIFT);
		if (!album.things.includes(GIFT.defId)) album.things.push(GIFT.defId);
	} else if (place === 'tree') {
		for (const owl of voyage.animals) owl.by = by;
		if (!album.friends.includes('owl')) album.friends.push('owl');
	} else
		for (const star of voyage.stars.slice(0, 3)) {
			if (star.got) continue;
			star.got = true;
			album.stars++;
			world.events.push({ t: 'gotStar', by });
		}
	world.events.push({ t: 'secret', place, by, at: [x + 0.5, y, z + 0.5] });
}

/** Home again. What has been built stays there. */
export function endVoyage(world: World) {
	if (!world.voyage) return;
	const { before, past } = world.voyage;
	for (const p of world.players.values()) getOut(world, p);
	world.isle = packIsle(world);
	goOn(world, before);
	Object.assign(world, past);
	world.voyage = null;
	world.events.push({ t: 'voyageOver' });
}

/** 🏠: everybody sails home. Only who began it may say so while they are there, so that nobody spoils it for the others. */
export function leaveVoyage(world: World, by: string): Reason | null {
	const { voyage } = world;
	if (voyage?.step !== 'here') return 'notPlaying';
	if (!stillLeads(world, voyage.by, by)) return 'notYours';
	for (const p of world.players.values()) {
		getOut(world, p);
		p.ride = null;
		p.vy = 0;
		stand(p);
	}
	setObject(world, SHIP.id, null);
	world.ask = null;
	voyage.step = 'back';
	voyage.wait = 0;
	aboard(world, voyage);
	world.events.push({ t: 'voyageStep', step: 'back' });
	return null;
}
