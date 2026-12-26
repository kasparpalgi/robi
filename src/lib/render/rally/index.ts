import { Group } from 'three';
import { SIDE_COLORS } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { GATES } from '#lib/sim/races/rally.ts';
import { hourOf, type GameEvent, type World } from '#lib/sim/world.ts';
import { palette } from '../palette.ts';
import { courseView } from '../race.ts';
import { createDrops } from '../sea/drops.ts';
import { ease, type V } from '../sea/parts.ts';
import { createRide } from '../sea/ride.ts';
import { roadAt } from './car.ts';
import { createForest } from './forest.ts';
import { createWheelMarks } from './marks.ts';
import { createTrack, gateAt, middle } from './track.ts';

// All that the rally (sim/races/rally.ts) has round its cars (car.ts): the road, the forest, dust, mud, wheel marks, sparks and
// fireworks, and the camera behind the car. Built when it is first needed. Reads the world; never changes it.

const TOP = 7; // blocks a second
const GOLD_HOUR = 0.55; // how far the sky is towards the sunset while they drive
const DUST = [0xd9b48a, 0xe6c9a3, 0xc99f74];
const MUDDY = [0x6b4a2f, 0x7d5838, 0x553921];
const BLAZE = [0x5affd8, 0xffffff, 0xffd23f];
const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

function build() {
	const [land, track, forest] = [new Group(), createTrack(), createForest()];
	land.add(track.group, forest.group);
	return { land, track, forest };
}

export function createRally(world: World) {
	const group = new Group();
	const [drops, marks, ride] = [createDrops(), createWheelMarks(), createRide(world, 'car')];
	const cars = [0, 1].map(() => ({ pos: [0, 0, 0] as V, yaw: Math.PI, speed: 0 }));
	group.add(drops.mesh, marks.mesh);
	group.visible = false;
	let scenery: ReturnType<typeof build> | null = null;
	let last: Race | null = null;
	let dusk = 0; // the sky, 0..1
	let rush = 0; // how much the child's car is pushed, 0..1
	let bang = 0; // seconds to the next firework

	const seen = () => (world.race?.game.car ? world.race : null);

	/** Where the runner of a lane is. */
	const runner = (race: Race, lane: number) => {
		const { who } = race.sides[lane];
		if (who === 'friend') return race.friend!.pos;
		return (world.robots.find((r) => r.id === who) ?? world.players.get(race.by))?.pos;
	};

	function begin(race: Race) {
		if (!scenery) group.add((scenery = build()).land);
		scenery.land.position.set(...race.at);
		drops.clear();
		marks.clear();
		[bang, rush] = [0, 0];
		for (const [lane, car] of cars.entries())
			Object.assign(car, { pos: [...(runner(race, lane) ?? race.at)], yaw: Math.PI, speed: 0 });
	}

	/** Its dust and its marks, and flames while it is pushed. */
	function drive(race: Race, lane: number, dt: number) {
		const car = cars[lane];
		const to = runner(race, lane);
		if (!to || !dt) return;
		const moved = to.map((v, i) => (v - car.pos[i]) * ease(25, dt));
		car.pos = car.pos.map((v, i) => v + moved[i]) as V;
		const speed = Math.hypot(moved[0], moved[2]) / dt;
		car.speed += (speed - car.speed) * ease(8, dt);
		if (speed > 0.6) car.yaw = Math.atan2(moved[0], moved[2]);
		const [x, y, z] = car.pos;
		const [sx, sz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
		const ground = race.at[1];
		const tail: V = [x - sx * 1.1, Math.max(y, ground) + 0.2, z - sz * 1.1];
		if (race.sides[lane].push && Math.random() < dt * 70)
			drops.throwOne(
				[tail[0], tail[1] + 0.25, tail[2]],
				[-sx * 3 + any(0.8), any(0.8), -sz * 3 + any(0.8)],
				0.13,
				0.35,
				BLAZE[Math.floor(Math.random() * 3)],
				0
			);
		if (y > ground + 0.2 || car.speed < 1) return;
		marks.roll(lane, x - sx * 0.6, ground + 0.045 + roadAt(z - race.at[2]), z - sz * 0.6, car.yaw);
		if (Math.random() > dt * 34 * Math.min(1.3, car.speed / TOP)) return;
		const [colors, falls] = race.sides[lane].wet ? [MUDDY, 11] : [DUST, -0.6];
		for (const side of [-0.45, 0.45])
			drops.throwOne(
				[tail[0] + sz * side, tail[1], tail[2] - sx * side],
				[any(0.5) - sx * 0.8, race.sides[lane].wet ? 2.6 : 0.7, any(0.5) - sz * 0.8],
				race.sides[lane].wet ? 0.1 : 0.16 + Math.random() * 0.14,
				0.75,
				hourOf(world) > 20 || hourOf(world) < 6 ? 0x6f6076 : colors[Math.floor(Math.random() * 3)],
				falls
			);
	}

	/** Over the finish, in the winner's colour. */
	function fireworks(race: Race, dt: number) {
		if ((bang -= dt) > 0) return;
		bang = 0.45 + Math.random() * 0.35;
		const [x, y, z] = race.at;
		const lane = race.winner ?? 0;
		const colors = [palette.blocks[SIDE_COLORS[lane]], 0xffffff, [0xff7ab8, 0xffd23f][lane]];
		drops.firework(
			[x + middle(lane) + any(8), y + 6.5 + Math.random() * 4, z + 50 + Math.random() * 4],
			colors
		);
	}

	return {
		group,
		/** Which blocks are drawn meanwhile: none, for the road and the forest are drawn here. Null: all. */
		drawn: () => (seen() ? () => false : null),
		/** Once a frame. `feet`: where the child's own avatar is drawn. */
		update(dt: number, feet: readonly number[]) {
			const race = seen();
			group.visible = Boolean(race);
			dusk +=
				((race ? (race.step === 'over' ? 1 : GOLD_HOUR) : 0) - dusk) * ease(race ? 1.2 : 4, dt);
			const pushed = race?.step === 'run' && Boolean(race.sides[0].push);
			rush += (Number(pushed) - rush) * ease(5, dt);
			if (race && race !== last) begin(race);
			last = race;
			if (race && scenery) {
				const t = performance.now() / 1000;
				for (const lane of cars.keys()) drive(race, lane, dt);
				scenery.track.update(dt, t, race, cars[0].pos[2] - race.at[2]);
				scenery.forest.update(
					t,
					cars.map((c) => c.pos[2] - race.at[2]),
					race.step === 'over'
				);
				if (race.step === 'over') fireworks(race, dt);
				drops.update(dt, race.at[1]);
			}
			ride.update(dt, courseView(world) ?? { at: [0, 0, 0], away: 9 }, feet, cars[0].speed);
		},
		/** Where the camera rides, once the race has begun. */
		view: ride.view,
		rush: () => (rush > 0.01 ? rush : 0),
		/** How far the sky is towards the sunset. */
		evening: () => (dusk > 0.01 ? dusk : 0),
		/** The world's events from this frame: mud flies, and a gate throws sparks. */
		changed(events: GameEvent[]) {
			const race = seen();
			if (!race) return;
			for (const e of events) {
				if (e.t === 'raceTrick' && e.trick === 'mud') {
					const [x, y, z] = cars[e.lane].pos;
					for (let i = 0; i < 22; i++)
						drops.throwOne(
							[x, y + 0.2, z],
							[any(3), 2 + Math.random() * 4, any(3)],
							0.08 + Math.random() * 0.1,
							0.9,
							MUDDY[i % 3]
						);
				}
				if ((e.t !== 'racePlace' && e.t !== 'racePick') || !race.sides[e.lane].done) continue;
				const row = GATES[(race.sides[e.lane].done - 1) % GATES.length];
				for (const side of [-1, 1]) {
					const at = gateAt(e.lane, row, side).map((v, i) => v + race.at[i]) as V;
					for (let i = 0; i < 12; i++)
						drops.throwOne(
							at,
							[any(2.5), 1 + Math.random() * 4, any(2.5)],
							0.1,
							0.9,
							[palette.blocks[SIDE_COLORS[e.lane]], 0xffffff, 0xffd23f][i % 3],
							9
						);
				}
			}
		}
	};
}
