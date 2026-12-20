import { moveBody } from './collide.ts';
import type { World } from './world.ts';

// The fixed 20 Hz step. Real seconds go in, whole ticks come out, so the same commands always
// give the same world. One game day is 10 real minutes.

export const TICK_SECONDS = 1 / 20;
export const TICKS_PER_DAY = 10 * 60 * 20;
const HOUR = TICKS_PER_DAY / 24; // 500 ticks
const DAWN = 6 * HOUR;
const DUSK = 20 * HOUR;
const MAX_CATCH_UP = 0.25; // seconds: a slow frame or a hidden tab does not fast-forward the world
const WALK_SPEED = 4; // blocks a second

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

function tick(world: World) {
	world.time++;
	const t = world.time % TICKS_PER_DAY;
	const { day } = clockOf(world.time);
	if (t === DAWN) world.events.push({ t: 'dayBroke', day });
	if (t === DUSK) world.events.push({ t: 'nightFell', day });
	walk(world);
}

/** The player walks straight towards a walkTo target and stops there, or at whatever is in the way. */
function walk(world: World) {
	const p = world.player;
	let vx = 0;
	let vz = 0;
	if (p.target) {
		const dx = p.target[0] + 0.5 - p.pos[0];
		const dz = p.target[2] + 0.5 - p.pos[2];
		const d = Math.hypot(dx, dz);
		const speed = Math.min(WALK_SPEED, d / TICK_SECONDS) / (d || 1);
		vx = dx * speed;
		vz = dz * speed;
	}
	const [x, , z] = p.pos;
	moveBody(world, p, vx, vz, false, TICK_SECONDS);
	if (p.target && p.pos[0] === x && p.pos[2] === z) p.target = null;
}
