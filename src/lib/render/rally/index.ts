import { Group } from 'three';
import type { RoadKind } from '#lib/shared/garage.ts';
import { colorOf, widthOf } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { isSoft, rally, roadOf } from '#lib/sim/races/rally.ts';
import { forTwo, runnerIn } from '#lib/sim/races/types.ts';
import { ROADS } from '#lib/sim/races/roads.ts';
import { type GameEvent, type World } from '#lib/sim/world.ts';
import { palette } from '../palette.ts';
import { courseView } from '../race.ts';
import { createDrops } from '../sea/drops.ts';
import { ease, type V } from '../sea/parts.ts';
import { createRide } from '../sea/ride.ts';
import { createSnow } from '../voyage/winter.ts';
import { isDark, roadAt } from './car.ts';
import { createCones } from './cones.ts';
import { createGhost } from './ghost.ts';
import { createLand } from './land.ts';
import { LOOKS } from './looks.ts';
import { createWheelMarks } from './marks.ts';
import { middle } from './parts.ts';
import { createTrack, gateAt } from './track.ts';
import { lanterns } from './walls.ts';

// All that the rally (sim/races/rally.ts) has round its cars (car.ts): the road and the land (looks.ts), cones, dust, mud, wheel marks, sparks and
// fireworks, the child's own best run, and the camera behind the car. A road is built when it is first needed. Reads the world; never changes it.

const TOP = 7; // blocks a second
const BLAZE = [0x5affd8, 0xffffff, 0xffd23f];
const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

function build(road: RoadKind) {
	const [group, track, land] = [new Group(), createTrack(road), createLand(road)];
	const cones = createCones(ROADS[road]);
	const snow = road === 'snow' ? createSnow() : null;
	group.add(track.group, land.group, cones.group);
	if (road === 'desert') group.add(...lanterns(widthOf(rally), [48, 40, 33, 23, 14, 5]));
	return { group, track, land, cones, snow };
}

export function createRally(world: World) {
	const group = new Group();
	const [drops, marks, ride] = [createDrops(), createWheelMarks(), createRide(world, 'car')];
	const cars = [0, 1].map(() => ({ pos: [0, 0, 0] as V, yaw: Math.PI, speed: 0 }));
	const ghost = createGhost();
	group.add(drops.mesh, marks.mesh);
	group.visible = false;
	const built = new Map<RoadKind, ReturnType<typeof build>>();
	let scenery: ReturnType<typeof build> | null = null; // of this road
	let honked = 9; // seconds since 📯
	let last: Race | null = null;
	let dusk = 0; // the sky, 0..2 (sky.ts)
	let rush = 0; // how much the child's car is pushed, 0..1
	let bang = 0; // seconds to the next firework

	const seen = () => (world.race?.game.car ? world.race : null);

	/** Where the runner of a lane is. */
	const runner = (race: Race, lane: number) => runnerIn(world, race, lane).pos;

	function begin(race: Race) {
		scenery = built.get(race.road) ?? build(race.road);
		built.set(race.road, scenery);
		group.clear();
		group.add(scenery.group, drops.mesh, marks.mesh);
		if (scenery.snow) group.add(scenery.snow.points);
		scenery.group.add(ghost.group);
		scenery.group.position.set(...race.at);
		scenery.track.paint(race);
		ghost.begin(race);
		marks.paint(LOOKS[race.road].marks);
		drops.clear();
		marks.clear();
		[bang, rush, honked] = [0, 0, 9];
		for (const [lane, car] of cars.entries())
			Object.assign(car, { pos: [...runner(race, lane)], yaw: Math.PI, speed: 0 });
	}

	/** Its dust and its marks, and flames while it is pushed. */
	function drive(race: Race, lane: number, dt: number) {
		const car = cars[lane];
		const to = runner(race, lane);
		if (!dt) return;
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
		marks.roll(
			lane,
			x - sx * 0.6,
			ground + 0.045 + roadAt(roadOf(race), z - race.at[2]),
			z - sz * 0.6,
			car.yaw
		);
		if (Math.random() > dt * 34 * Math.min(1.3, car.speed / TOP)) return;
		const { dust, splash } = LOOKS[race.road];
		const wet = isSoft(race, lane, car.pos);
		const [colors, falls] = wet ? [splash, 11] : [dust, -0.6];
		const dark = isDark(world) && race.road !== 'desert'; // that one's dust is dark already
		for (const side of [-0.45, 0.45])
			drops.throwOne(
				[tail[0] + sz * side, tail[1], tail[2] - sx * side],
				[any(0.5) - sx * 0.8, wet ? 2.6 : 0.7, any(0.5) - sz * 0.8],
				wet ? 0.1 : 0.16 + Math.random() * 0.14,
				0.75,
				dark ? 0x6f6076 : colors[Math.floor(Math.random() * 3)],
				falls
			);
	}

	/** Over the finish, in the winner's colour. */
	function fireworks(race: Race, dt: number) {
		if ((bang -= dt) > 0) return;
		bang = 0.45 + Math.random() * 0.35;
		const [x, y, z] = race.at;
		const lane = race.winner ?? 0;
		const colors = [palette.blocks[colorOf(race, lane)], 0xffffff, [0xff7ab8, 0xffd23f][lane]];
		drops.firework(
			[x + middle(lane) + any(8), y + 6.5 + Math.random() * 4, z + 50 + Math.random() * 4],
			colors
		);
	}

	return {
		group,
		/** Which blocks are drawn meanwhile: none, for the road and the forest are drawn here. Null: all. */
		drawn: () => (seen() ? () => false : null),
		/** Once a frame. `feet`: where the child's own avatar is drawn. `aspect`: of the picture. */
		update(dt: number, feet: readonly number[], aspect = 1) {
			const race = seen();
			group.visible = Boolean(race);
			const { evening } = LOOKS[race?.road ?? 'forest'];
			dusk +=
				((race ? (race.step === 'over' ? Math.max(1, evening) : evening) : 0) - dusk) *
				ease(race ? 1.2 : 4, dt);
			const pushed = race?.step === 'run' && Boolean(race.sides[0].push);
			rush += (Number(pushed) - rush) * ease(5, dt);
			if (race && race !== last) begin(race);
			last = race;
			if (race && scenery) {
				const t = performance.now() / 1000;
				for (const lane of cars.keys()) drive(race, lane, dt);
				scenery.track.update(dt, t, race, cars[0].pos[2] - race.at[2]);
				const rows = cars.map((c) => c.pos[2] - race.at[2]);
				honked += dt;
				scenery.land.update(t, rows, race.step === 'over', honked);
				scenery.cones.update(dt, race);
				scenery.snow?.update(cars[0].pos);
				ghost.update(dt, world, race, rows[0]);
				if (race.step === 'over') fireworks(race, dt);
				drops.update(dt, race.at[1]);
			}
			const from = courseView(world) ?? { at: [0, 0, 0], away: 9 };
			if (race && forTwo(race))
				ride.both(
					dt,
					from,
					cars.map((c) => c.pos),
					aspect
				);
			else ride.update(dt, from, feet, cars[0].speed);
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
				if (e.t === 'raceTrick' && e.trick === 'horn') honked = 0;
				if (e.t === 'raceTrick' && e.trick === 'cone') {
					const { yaw, speed } = cars[e.lane];
					const goes = [Math.sin(yaw) * speed, Math.cos(yaw) * speed] as const;
					scenery?.cones.hit(e.lane, e.cone!, goes);
				}
				if (e.t === 'raceTrick' && e.trick === roadOf(race).soft.is) {
					const { splash } = LOOKS[race.road];
					const [x, y, z] = cars[e.lane].pos;
					for (let i = 0; i < 22; i++)
						drops.throwOne(
							[x, y + 0.2, z],
							[any(3), 2 + Math.random() * 4, any(3)],
							0.08 + Math.random() * 0.1,
							0.9,
							splash[i % 3]
						);
				}
				if ((e.t !== 'racePlace' && e.t !== 'racePick') || !race.sides[e.lane].done) continue;
				const { gates } = roadOf(race);
				const row = gates[(race.sides[e.lane].done - 1) % gates.length];
				for (const side of [-1, 1]) {
					const at = gateAt(e.lane, row, side).map((v, i) => v + race.at[i]) as V;
					for (let i = 0; i < 12; i++)
						drops.throwOne(
							at,
							[any(2.5), 1 + Math.random() * 4, any(2.5)],
							0.1,
							0.9,
							[palette.blocks[colorOf(race, e.lane)], 0xffffff, 0xffd23f][i % 3],
							9
						);
				}
			}
		}
	};
}
