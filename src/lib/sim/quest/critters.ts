import type { Vec3 } from '#lib/shared/save.ts';
import { WAYS, cellBeside, glide } from '../animals.ts';
import { hypot } from '../hypot.ts';
import { cellOf, findPath } from '../path.ts';
import { nearestPlayer } from '../players.ts';
import type { Rng } from '../rng.ts';
import { follow } from '../robots/walk.ts';
import type { Animal, World } from '../world.ts';
import type { Quest } from './quest.ts';

// How the animals of the adventure get about (quest.ts).

/** An animal of the adventure: in jam near its hiding place, and when it is clean, behind the player who washed it. */
export interface Critter extends Animal {
	jam: number;
	most: number;
	by: string; // who washed it. '': nobody yet
	path: Vec3[];
}
const SHY = 4; // blocks: an animal in jam hops away from who comes closer
const [HOPS, RUNS] = [2.4 / 20, 5 / 20]; // blocks a tick, in jam and clean

/** An animal in jam hops about where it hides, and away from who comes close. */
export function hopAbout(world: World, a: Critter, rng: Rng) {
	if (a.rest > 0) return void a.rest--;
	if (a.to) return glide(a, HOPS);
	const { pos } = nearestPlayer(world, a.pos);
	const from = ([x, , z]: readonly number[]) => hypot(x - pos[0], z - pos[2]);
	const cells = WAYS.map((way) => cellBeside(world, a, way)).filter((c) => c !== null);
	if (!cells.length) return void (a.rest = 20);
	if (from(a.pos) < SHY) a.to = cells.reduce((best, c) => (from(c) > from(best) ? c : best));
	else if (rng.chance(0.5)) a.to = rng.pick(cells);
	else a.rest = rng.int(5, 25);
}

/** A clean one runs after the player who washed it, in a row with the others. */
export function comeAlong(
	world: World,
	{ animals, wait }: Pick<Quest, 'animals' | 'wait'>,
	a: Critter,
	i: number
) {
	const { pos } = world.players.get(a.by) ?? nearestPlayer(world, a.pos);
	const before = animals.slice(0, i).filter((b) => b.by === a.by).length;
	const away = hypot(a.pos[0] - pos[0], a.pos[2] - pos[2]);
	if (away < 1.6 + before * 0.9) return void (a.path = []);
	const end = a.path.at(-1);
	const old = !end || hypot(end[0] + 0.5 - pos[0], end[2] + 0.5 - pos[2]) > 2;
	if (old && (wait + i * 3) % 10 === 0) a.path = findPath(world, cellOf(a.pos), cellOf(pos));
	follow(a, RUNS);
}
