import type { FriendKind, Vec3 } from '#lib/shared/save.ts';
import { animalAt, friendId } from '../animals.ts';
import type { Reason } from '../commands.ts';
import { layout } from '../island.ts';
import { cellOf } from '../path.ts';
import { placesOf } from '../places.ts';
import { nearestPlayer, stillLeads } from '../players.ts';
import { createRng, type Rng } from '../rng.ts';
import { say } from '../robots/speak.ts';
import { flatSpot } from '../spots.ts';
import type { World } from '../world.ts';
import { comeAlong, hopAbout, type Critter } from './critters.ts';
import { kingFor, tickKing, type King } from './king.ts';
import { pickStars, scatter, type Star } from './stars.ts';
import { KING, tickWash, type Dirty } from './wash.ts';

// "Moosiseiklus": it has rained jam, and the animals are covered in it. Everybody on the island looks for them and washes
// them clean (wash.ts). Then the Jam King comes (king.ts), and in him is a bear. It goes on the living island while all
// the rest goes on too, so on a shared one all play it together. Nobody can lose, and there is no clock.
// Friends and stars are kept at once (`world.album`). The adventure itself is not saved: a reload ends it.

export interface Quest {
	step: 'find' | 'king' | 'party';
	by: string; // who began it
	wait: number; // ticks in this step
	animals: Critter[];
	stars: Star[];
	king: King | null;
}

const SECOND = 20; // ticks
const FEW = 4; // animals the first time, and one more for each time after it, and for each friend who plays along
const JAM = 10; // squirts for an animal
const KING_JAM = 80; // and for the king
const KING_COMES = 3 * SECOND; // after the last animal
const PARTY = 14 * SECOND;
const KING_STARS = 5;
const HIDERS: FriendKind[] = ['cat', 'pig', 'bunny', 'fox', 'hedgehog', 'penguin'];
/** All that this adventure can bring to the island. */
export const WASHED: FriendKind[] = [...HIDERS, 'bear'];

export function startQuest(world: World, by: string): Reason | null {
	if (world.intro) return 'notYet';
	if (world.quest && world.quest.step !== 'party') return 'questing';
	endQuest(world);
	const { friends, rounds } = world.album;
	const rng = createRng(world.seed ^ (world.time * 31 + rounds));
	// The ones that are not friends yet come first.
	const cast = [
		...HIDERS.filter((k) => !friends.includes(k)),
		...HIDERS.filter((k) => friends.includes(k))
	].slice(0, FEW - 1 + Math.min(rounds, 2) + playing(world));
	const spots = hidingPlaces(world, rng);
	const animals = cast.map((kind, i): Critter => {
		const at = spots[i];
		return { ...animalAt(friendId(kind), kind, at), jam: JAM, most: JAM, by: '', path: [] };
	});
	world.animals = world.animals.filter((a) => !animals.some((b) => b.id === a.id));
	world.quest = { step: 'find', by, wait: 0, animals, stars: scatter(world, rng), king: null };
	world.events.push({ t: 'questStep', step: 'find' });
	tilk(world, 'jamStart');
	return null;
}

const playing = (world: World) => [...world.players.values()].filter((p) => !p.away).length;

/** One for each animal, in another order every time: open ground in all the corners of the island. */
function hidingPlaces(world: World, rng: Rng): Vec3[] {
	const { beach, lake, hill } = placesOf(world);
	const woods = layout(world.seed).woods.map(({ x, z }): Vec3 => [x, 0, z]);
	const left: Vec3[] = [beach, lake, hill, ...woods, [32, 0, 8]];
	const spots: Vec3[] = [];
	while (left.length) {
		const [near] = left.splice(rng.int(0, left.length - 1), 1);
		spots.push(flatSpot(world, 1, 1, near) ?? cellOf(nearestPlayer(world, near).pos));
	}
	return spots;
}

function tilk(world: World, line: string) {
	const robot = world.robots.find((r) => r.id === 'tilk');
	if (robot) say(world, robot, line);
}

/** It is over, or somebody has stopped it. What is clean stays on the island as a friend. */
export function endQuest(world: World) {
	const { quest } = world;
	if (!quest) return;
	world.quest = null;
	for (const p of world.players.values()) [p.wash, p.jam] = [null, 0];
	const home = placesOf(world).home;
	for (const { id, kind, pos, by } of quest.animals)
		if (by) world.animals.push({ ...animalAt(id, kind, home), pos });
	world.events.push({ t: 'questOver', won: quest.step === 'party' });
}

/** ✖: only who began it may stop it while they are there, so that nobody spoils it for the others. */
export function leaveQuest(world: World, by: string): Reason | null {
	const { quest } = world;
	if (!quest) return 'noQuest';
	if (!mayLeave(world, by)) return 'notYours';
	endQuest(world);
	return null;
}
export const mayLeave = (world: World, by: string) => stillLeads(world, world.quest?.by ?? '', by);

function go(world: World, quest: Quest, step: Quest['step']) {
	quest.step = step;
	quest.wait = 0;
	world.events.push({ t: 'questStep', step });
}

/** Once a tick, after the players have walked. */
export function tickQuest(world: World) {
	const { quest } = world;
	if (!quest) return;
	quest.wait++;
	const rng = createRng(world.seed ^ (world.time * 31 + quest.wait));
	for (const [i, a] of quest.animals.entries()) {
		if (a.jam) hopAbout(world, a, rng);
		else comeAlong(world, quest, a, i);
	}
	for (const [by, p] of world.players) {
		if (p.jam) p.jam--;
		const clean = tickWash(world, by, p, quest.wait);
		if (clean) washed(world, quest, clean, by);
	}
	pickStars(world, quest.stars);
	if (quest.step === 'find' && quest.animals.every((a) => !a.jam)) {
		go(world, quest, 'king');
		tilk(world, 'jamKing');
	}
	if (quest.step === 'king') {
		if (quest.king) tickKing(world, quest.king, rng);
		else if (quest.wait >= KING_COMES) {
			const jam = KING_JAM * (1 + 0.5 * (playing(world) - 1)) + 8 * Math.min(world.album.rounds, 3);
			quest.king = kingFor(world, nearestPlayer(world, placesOf(world).home).pos, jam);
		}
	}
	if (quest.step === 'party' && quest.wait >= PARTY) endQuest(world);
}

/** Something has become clean: an animal is a friend from now on, and out of the king comes a bear. */
function washed(world: World, quest: Quest, { id, pos }: Dirty, by: string) {
	const { album } = world;
	world.events.push({ t: 'cleaned', id, by, at: [...pos] });
	const befriend = (kind: FriendKind) => album.friends.includes(kind) || album.friends.push(kind);
	const animal = quest.animals.find((a) => a.id === id);
	if (animal) {
		animal.by = by;
		animal.to = null;
		befriend(animal.kind as FriendKind);
		if (quest.animals.filter((a) => a.by).length === 1) tilk(world, 'jamFirst');
	}
	if (id !== KING) return;
	const at = flatSpot(world, 1, 1, cellOf(pos)) ?? cellOf(pos);
	const bear = animalAt(friendId('bear'), 'bear', at);
	world.animals = world.animals.filter((a) => a.id !== bear.id);
	quest.animals.push({ ...bear, jam: 0, most: JAM, by, path: [] });
	quest.king = null;
	befriend('bear');
	album.stars += KING_STARS;
	album.rounds++;
	for (const p of world.players.values()) p.jam = 0;
	go(world, quest, 'party');
	tilk(world, 'jamWon');
}
