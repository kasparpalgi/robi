import { grow } from './farm.ts';
import { ROBOT_IDS } from './robots/walk.ts';
import { recall } from './robots/memory.ts';
import { drop } from './robots/orders.ts';
import { chat } from './robots/speak.ts';
import { dayOf, setObject, type World } from './world.ts';

// Morning and evening: the carrots grow, the lights go on and off, and the robots stop work.

const LIGHTS = ['lamp', 'window'];
function lights(world: World, on: boolean) {
	for (const o of world.objects.values())
		if (LIGHTS.includes(o.defId) && Boolean(o.state?.on) !== on)
			setObject(world, o.id, { ...o, state: { ...o.state, on } });
}

/** 06:00, or the end of a nap. One robot says good morning, or remembers yesterday. */
export function newDay(world: World) {
	const day = dayOf(world);
	world.events.push({ t: 'dayBroke', day });
	lights(world, false);
	grow(world);
	if (!world.living) return;
	const { robot, line } = recall(world) ?? { robot: ROBOT_IDS[day % 3], line: 'morning' };
	const speaker = world.robots.find((r) => r.id === robot);
	if (speaker) chat(world, speaker, line);
}

/** 20:00. The robots leave what they were doing by themselves, except a build they have begun. */
export function nightFall(world: World) {
	world.events.push({ t: 'nightFell', day: dayOf(world) });
	lights(world, true);
	for (const r of world.robots) {
		const first = r.queue[0];
		r.queue = r.queue.filter((j) => j.source !== 'schedule' || j.buildId);
		if (r.queue[0] !== first) drop(r);
	}
}
