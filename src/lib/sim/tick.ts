import { onField, pausedBy } from './aside.ts';
import { tickAsk } from './ask.ts';
import { moveBody } from './collide.ts';
import { onFoot } from './drive/seats.ts';
import { tickTrips } from './drive/trip.ts';
import { endRide, rideAt } from './ride.ts';
import { tickRobots } from './robots/brain.ts';
import { tickAnimals } from './animals.ts';
import { newDay, nightFall } from './day.ts';
import { tickMatch } from './match/match.ts';
import { tickIntro } from './onboarding.ts';
import { alongPath } from './path.ts';
import { playerOf } from './players.ts';
import { tickQuest } from './quest/quest.ts';
import { keepInLane, tickRace } from './race.ts';
import { spins } from './races/boat.ts';
import { playerIn } from './races/types.ts';
import { tickRow } from './robots/row.ts';
import { tickTag } from './tag/tag.ts';
import { sledding } from './voyage/sled.ts';
import { tickVoyage } from './voyage/voyage.ts';
import { DAWN, DUSK, TICKS_PER_DAY, TICKS_PER_HOUR, type Player, type World } from './world.ts';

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
	if (world.voyage) return tickVoyage(world, (p) => walk(world, p)); // and here
	tickAsk(world);
	const { race } = world;
	if (race) {
		tickRace(world); // the rest of the island waits
		for (const [lane, side] of race.sides.entries()) {
			const runner = playerIn(world, race, lane);
			if (runner && (!world.race || !spins(side))) walk(world, runner, lane);
		}
		return keepInLane(world);
	}
	if (world.find) return walk(world, playerOf(world, world.find.by)); // here too
	if (world.intro) tickIntro(world);
	else clock(world); // the sun waits for the intro
	for (const p of world.players.values()) walk(world, p);
	tickTrips(world);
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

/** A player walks along the path from walkTo, or where the keys and the stick point. One who is away goes on later. `lane`: in a race. */
export function walk(world: World, p: Player, lane = 0) {
	const { x: sx, z: sz, jump } = p.away ? STILL : p.steer;
	if (p.seat && !((sx || sz) && onFoot(world, p))) return; // in a car or a boat (drive/)
	if ((sx || sz) && !sledding(p)) endRide(p); // steering gets off, at the end of the ride
	if (p.ride) {
		p.pos = rideAt(p.ride);
		p.vy = 0;
		if (++p.ride.t > p.ride.ticks) p.ride = null;
		return;
	}
	const { race } = world;
	const rides = race && (race.game.pace?.(race, lane, p.pos) ?? race.game.boat);
	const sticky = p.jam > 0 && !pausedBy(world);
	const speed = rides ?? (sticky ? IN_JAM : WALK_SPEED);
	const climbs = !world.race && !onField(world);
	// Off a high edge (down.ts): straight down first, and then on. More than a jump is high.
	const drops = climbs && !p.onGround && p.path.length > 0 && p.pos[1] > p.path[0][1] + 1.5;
	let vx = 0;
	let vz = 0;
	if (sx || sz) {
		p.path = []; // steering takes over from a tap
		vx = sx * speed;
		vz = sz * speed;
	} else if (p.path.length && !p.away && !drops) [vx, vz] = alongPath(p, speed, TICK_SECONDS);
	if (race?.game.slide) [vx, vz] = race.game.slide(race, lane, p.pos, [vx, vz]);
	const [x, , z] = p.pos;
	const stood = p.onGround;
	moveBody(world, p, vx, vz, jump && !rides && !sticky, TICK_SECONDS, climbs); // in a race the child jumps by itself
	p.steer.jump = false; // held keys send it again next frame
	// Done when the path is walked, or when something in the way has stopped the avatar (in a jump or a fall, not yet).
	const stopped = stood && p.onGround && p.pos[0] === x && p.pos[2] === z;
	if (!p.away && stopped) p.path = [];
	if (!p.path.length) p.target = null;
}
