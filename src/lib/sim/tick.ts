import { laid, pausedBy } from './aside.ts';
import { tickAsk } from './ask.ts';
import { moveBody } from './collide.ts';
import { endRide, rideAt } from './ride.ts';
import { tickRobots } from './robots/brain.ts';
import { tickAnimals } from './animals.ts';
import { newDay, nightFall } from './day.ts';
import { tickMatch } from './match/match.ts';
import { tickIntro } from './onboarding.ts';
import { playerOf } from './players.ts';
import { tickQuest } from './quest/quest.ts';
import { keepInLane, tickRace } from './race.ts';
import { spins } from './races/boat.ts';
import { tickRow } from './robots/row.ts';
import { tickTag } from './tag/tag.ts';
import { DAWN, DUSK, TICKS_PER_DAY, TICKS_PER_HOUR, type Player, type World } from './world.ts';
import { hypot } from './hypot.ts';

// The fixed 20 Hz step. Real seconds go in, whole ticks come out, so the same commands always
// give the same world. One game day is 10 real minutes.

export const TICK_SECONDS = 1 / 20;
export { TICKS_PER_DAY };
const MAX_CATCH_UP = 0.25; // seconds: a slow frame or a hidden tab does not fast-forward the world
const WALK_SPEED = 4; // blocks a second
const IN_JAM = 1.4; // covered in jam (quest/king.ts)

export const clockOf = (time: number) => ({
	day: Math.floor(time / TICKS_PER_DAY) + 1,
	minute: ((time % TICKS_PER_DAY) * 1440) / TICKS_PER_DAY
});
export const timeOf = ({ day, minute }: { day: number; minute: number }) =>
	(day - 1) * TICKS_PER_DAY + Math.round((minute * TICKS_PER_DAY) / 1440);

/** Advances the world by `dt` real seconds. Returns how many ticks ran. */
export function step(world: World, dt: number): number {
	world.acc = Math.min(world.acc + dt, MAX_CATCH_UP);
	let ticks = 0;
	while (world.acc >= TICK_SECONDS - 1e-9) {
		world.acc -= TICK_SECONDS;
		tick(world);
		ticks++;
	}
	return ticks;
}

/** One tick of 1/20 s. */
export function tick(world: World) {
	if (world.match) return tickMatch(world, (p) => walk(world, p)); // everything else waits
	if (world.tag) return tickTag(world, (p) => walk(world, p)); // here too
	tickAsk(world);
	if (world.race) {
		const runner = playerOf(world, world.race.by);
		tickRace(world); // the rest of the island waits
		if (!world.race || !spins(world.race.sides[0])) walk(world, runner);
		return keepInLane(world);
	}
	if (world.find) return walk(world, playerOf(world, world.find.by)); // here too
	if (world.intro) tickIntro(world);
	else clock(world); // the sun waits for the intro
	for (const p of world.players.values()) walk(world, p);
	tickQuest(world);
	tickRow(world);
	tickRobots(world);
	if (world.living) tickAnimals(world);
}

function clock(world: World) {
	world.time++;
	const t = world.time % TICKS_PER_DAY;
	if (t === DAWN * TICKS_PER_HOUR) newDay(world);
	if (t === DUSK * TICKS_PER_HOUR) nightFall(world);
}

const STILL: Player['steer'] = { x: 0, z: 0, jump: false };

/** A player walks along the path from walkTo, or where the keys and the stick point. One who is away goes on later. */
export function walk(world: World, p: Player) {
	const { x: sx, z: sz, jump } = p.away ? STILL : p.steer;
	if (sx || sz) endRide(p); // steering gets off, at the end of the ride
	if (p.ride) {
		p.pos = rideAt(p.ride);
		p.vy = 0;
		if (++p.ride.t > p.ride.ticks) p.ride = null;
		return;
	}
	const boat = world.race?.game.boat;
	const sticky = p.jam > 0 && !pausedBy(world);
	const speed = boat ?? (sticky ? IN_JAM : WALK_SPEED);
	const climbs = !world.race && !laid(world);
	let vx = 0;
	let vz = 0;
	if (sx || sz) {
		p.path = []; // steering takes over from a tap
		vx = sx * speed;
		vz = sz * speed;
	} else if (p.path.length && !p.away) [vx, vz] = alongPath(p, speed);
	const [x, , z] = p.pos;
	moveBody(world, p, vx, vz, jump && !boat && !sticky, TICK_SECONDS, climbs); // in a race the child jumps by itself
	p.steer.jump = false; // held keys send it again next frame
	// Done when the path is walked, or when something in the way has stopped the avatar (in a jump, not yet).
	if (!p.away && p.onGround && p.path.length && p.pos[0] === x && p.pos[2] === z) p.path = [];
	if (!p.path.length) p.target = null;
}

/** The velocity for one tick along the path: a step of walking, round any corners it reaches. */
function alongPath(p: Player, speed: number): [number, number] {
	let left = speed * TICK_SECONDS;
	let [cx, cz] = [p.pos[0], p.pos[2]];
	let [dx, dz] = [0, 0];
	while (left > 1e-9 && p.path.length) {
		const ex = p.path[0][0] + 0.5 - cx;
		const ez = p.path[0][2] + 0.5 - cz;
		const d = hypot(ex, ez);
		const k = d <= left + 1e-9 ? 1 : left / d;
		[dx, dz, cx, cz] = [dx + ex * k, dz + ez * k, cx + ex * k, cz + ez * k];
		left -= d * k;
		if (k === 1) p.path.shift();
	}
	return [dx / TICK_SECONDS, dz / TICK_SECONDS];
}
