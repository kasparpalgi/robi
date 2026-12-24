import type { ObjectInstance } from '#lib/shared/save.ts';
import { objectBox, toWorld } from '../collide.ts';
import { RIDE_TICKS, type Ride } from '../ride.ts';
import { newDay } from '../day.ts';
import { tend } from '../farm.ts';
import { chat } from '../robots/speak.ts';
import { openChest } from '../treasure.ts';
import {
	DAWN,
	TICKS_PER_DAY,
	TICKS_PER_HOUR,
	hourOf,
	setObject,
	type Player,
	type World
} from '../world.ts';
import type { ObjectDef } from './types.ts';
import { hypot } from '../hypot.ts';

// What a tap does to the world (the rest of a tap, the animation, is the renderer's). A tap is
// not undoable: it plays, and ↶ stays for what the child built.

const NEAR = 4; // blocks from the object that the avatar must be for a ride
const TRAMPOLINE_JUMP = 16; // blocks/s: about 4 blocks high
const WAKE = 8; // o'clock, after a nap

/** Does the tap work from here? Rides need the avatar close, the rest work from anywhere. */
export function reaches({ pos }: Player, obj: ObjectInstance): boolean {
	const { min, max } = objectBox(obj);
	const [px, py, pz] = pos;
	const dx = Math.max(min[0] - px, 0, px - max[0]);
	const dz = Math.max(min[2] - pz, 0, pz - max[2]);
	return hypot(dx, dz) <= NEAR && Math.abs(py - min[1]) <= 4;
}

const patch = (world: World, obj: ObjectInstance, state: Record<string, number | boolean>) =>
	setObject(world, obj.id, { ...obj, state: { ...obj.state, ...state } });

/** Carries out a player's tap on an object. Returns false when the avatar is too far away for a ride. */
export function runTap(world: World, p: Player, obj: ObjectInstance, def: ObjectDef): boolean {
	const ride = (kind: Ride['kind'], from: Ride['from'], to: Ride['to']) => {
		const [x0, , z0] = toWorld(obj, [0, 0, 0]);
		const [x1, , z1] = toWorld(obj, [0, 0, 1]);
		p.ride = { kind, from, to, dir: [x1 - x0, z1 - z0], t: 0, ticks: RIDE_TICKS[kind] };
		p.path = [];
		p.target = null;
	};
	switch (def.tap) {
		case 'toggle':
			patch(world, obj, { on: !obj.state?.on });
			break;
		case 'grow':
			if (!tend(world, obj, true)) {
				const tilk = world.robots.find((r) => r.id === 'tilk');
				if (tilk) chat(world, tilk, 'waitGrow');
			}
			break;
		case 'open':
			if (!reaches(p, obj)) return false;
			openChest(world, obj);
			break;
		case 'slideAvatar':
		case 'swingAvatar':
		case 'nap':
		case 'trampoline': {
			if (!reaches(p, obj)) return false;
			const seat = toWorld(obj, def.seat ?? [0.5, 1, 0.5]);
			if (def.tap === 'trampoline') {
				p.pos = seat;
				p.vy = TRAMPOLINE_JUMP;
				p.onGround = false;
				p.ride = null;
			} else if (def.tap === 'slideAvatar') ride('slide', seat, toWorld(obj, def.exit ?? seat));
			else if (def.tap === 'swingAvatar') ride('swing', seat, seat);
			else {
				ride('nap', seat, seat);
				const day = Math.floor(world.time / TICKS_PER_DAY);
				const hour = hourOf(world);
				world.time = (hour < WAKE ? day : day + 1) * TICKS_PER_DAY + WAKE * TICKS_PER_HOUR;
				if (hour < DAWN || hour >= WAKE) newDay(world); // else this day has already begun
			}
			break;
		}
	}
	world.events.push({ t: 'objectTapped', id: obj.id });
	return true;
}
