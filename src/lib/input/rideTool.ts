import { sfx } from '#lib/audio/sfx.ts';
import { view } from '#lib/game.svelte.ts';
import { act, myPlayer } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import { reaches } from '#lib/sim/collide.ts';
import { rideable, ridersOf, tripOf } from '#lib/sim/drive/seats.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import { approach } from './objects.ts';

const FULL = 8; // blocks a second: the motor's highest tone

/**
 * In a car or a boat (sim/drive/): what a tap does there, 🚪 and the sounds. A tap on a car gets in, as on a swing (objectTool.ts). A
 * guest, who may tap no objects, sits beside one of the family with it.
 */
export function createRideTool(
	world: World,
	renderer: Pick<Renderer, 'pick' | 'pickObject'>,
	select: (id: string | null) => void
) {
	let hums = false; // the motor is on
	let wanted: string | null = null; // the car that a guest is walking to

	const sit = (id: string) => act(world, { t: 'sit', id });
	/** 🚪, or a tap on one's own car. Then its buttons are there, to paint it or take it away, unless the other one stays in it. */
	function out() {
		const { seat } = myPlayer(world);
		if (!seat) return;
		act(world, { t: 'getOut' }, ({ ok }) => {
			if (ok && !view.visitor && !view.intro && !ridersOf(world, seat.in).length) select(seat.in);
		});
	}

	return {
		out,
		/** A tap with nothing in hand. False: it was not for a car. */
		tap(x: number, y: number): boolean {
			const id = renderer.pickObject(x, y);
			const obj = world.objects.get(id ?? '');
			const { seat } = myPlayer(world);
			wanted = null;
			if (!seat) {
				if (!view.visitor || !obj || !rideable(world, obj)) return false;
				if (!ridersOf(world, obj.id).some((p) => p.seat!.wheel)) return false;
				if (reaches(myPlayer(world), obj)) sit(obj.id);
				else act(world, { t: 'walkTo', at: approach(obj) }, () => (wanted = obj.id));
				return true;
			}
			if (id === seat.in) out();
			else if (seat.wheel && obj?.defId === 'ramp') act(world, { t: 'tapObject', id: obj.id });
			else {
				const at = obj ? approach(obj) : renderer.pick(x, y);
				if (at) act(world, { t: 'walkTo', at }, ({ ok }) => ok || sfx.nope()); // beside a driver one goes where they go
			}
			return true;
		},
		heard(e: GameEvent) {
			if (e.t !== 'trick') return;
			if (e.trick === 'jump') sfx.go();
			if (e.trick === 'splash') sfx.splash();
			if (e.trick === 'cone') sfx.pop();
			if (e.trick === 'slalom') sfx.win();
		},
		/** Once a frame. */
		frame() {
			const me = myPlayer(world);
			const car = wanted ? world.objects.get(wanted) : undefined;
			if (car && reaches(me, car)) sit(car.id);
			if (!me.path.length || (car && reaches(me, car))) wanted = null;
			if (me.seat && view.selected === me.seat.in) select(null);
			const trip = tripOf(world, me.seat?.in);
			if (trip) sfx.motor(Math.min(1, Math.hypot(...trip.v) / FULL));
			else if (hums) sfx.motor(null);
			hums = Boolean(trip);
		}
	};
}
