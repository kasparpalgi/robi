import { CylinderGeometry, Group } from 'three';
import { SIDE_COLORS, widthOf } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { logAt } from '#lib/sim/races/boat.ts';
import { forTwo, runnerIn } from '#lib/sim/races/types.ts';
import { SAND, WATER, blockAt, isSolid, type GameEvent, type World } from '#lib/sim/world.ts';
import { palette } from '../palette.ts';
import { courseView } from '../race.ts';
import { createDrops, createRings } from './drops.ts';
import { createIslets, isletCells, underPier } from './islets.ts';
import { createJassu } from './jassu.ts';
import { SURFACE, add, ease, mat, type V } from './parts.ts';
import { createRide } from './ride.ts';
import { createShore } from './shore.ts';
import { createWake } from './wake.ts';
import { createWater } from './water.ts';

// All that the speedboat race (sim/races/boat.ts) has round its boats (../boat.ts): the open sea, two islands, Jassu,
// the logs, wakes, spray and fireworks, and its own camera. Reads the world; never changes it.

const TOP = 5.5; // blocks a second: a boat at full speed

function log() {
	const log = new Group();
	add(log, new CylinderGeometry(0.28, 0.28, 1.6, 10), mat(palette.trunk), [0, 0, 0]);
	for (const y of [-0.81, 0.81])
		add(log, new CylinderGeometry(0.22, 0.22, 0.02, 10), mat(0xf0d2a4), [0, y, 0]);
	log.rotation.z = Math.PI / 2;
	return log;
}

export function createSeaRace(world: World) {
	const group = new Group();
	const land = new Group(); // moves to the corner of the course
	const [water, islets, shore] = [createWater(), createIslets(), createShore()];
	const [drops, rings, ride] = [createDrops(), createRings(), createRide(world, 'boat')];
	const jassu = createJassu(drops);
	const logs = [log(), log()];
	const boats = [0, 1].map(() => ({ wake: createWake(), pos: [0, 0, 0] as V, yaw: 0, speed: 0 }));
	land.add(water.mesh, islets.group, shore.group);
	group.add(land, jassu.group, ...logs, drops.mesh, rings.group, ...boats.map((b) => b.wake.mesh));
	group.visible = false;
	let last: Race | null = null;
	let dusk = 0; // the sky at the end, 0..1
	let bang = 0; // seconds to the next firework

	const seen = () => (world.race?.game.boat ? world.race : null);

	/** Where the runner of a lane is. */
	const runner = (race: Race, lane: number) => runnerIn(world, race, lane).pos;

	function begin(race: Race) {
		const [x0, y0, z0] = race.at;
		land.position.set(x0, y0, z0);
		water.mesh.position.y = SURFACE;
		const [sand, rocks]: V[][] = [isletCells(), []];
		for (let x = 0; x < widthOf(race.game); x++)
			for (let z = 0; z < race.game.depth; z++) {
				const block = blockAt(world, x0 + x, y0, z0 + z);
				if (block === SAND) sand.push([x, 0, z]);
				else if (isSolid(block)) rocks.push([x, 0, z]);
			}
		shore.lay(sand, rocks);
		drops.clear();
		bang = 0;
		for (const [lane, b] of boats.entries()) {
			b.wake.clear();
			b.pos = [...runner(race, lane)];
			[b.yaw, b.speed] = [Math.PI, 0];
		}
	}

	function sail(race: Race, lane: number, dt: number) {
		const b = boats[lane];
		const to = runner(race, lane);
		if (!dt) return;
		const k = ease(25, dt);
		const [dx, dz] = [(to[0] - b.pos[0]) * k, (to[2] - b.pos[2]) * k];
		b.pos = [b.pos[0] + dx, race.at[1], b.pos[2] + dz];
		const speed = Math.hypot(dx, dz) / dt;
		b.speed += (speed - b.speed) * ease(8, dt);
		if (speed > 0.4) b.yaw = Math.atan2(dx, dz);
		const power = Math.min(1, b.speed / TOP);
		const [sx, sz] = [Math.sin(b.yaw), Math.cos(b.yaw)];
		const at = (ahead: number, side: number): V => [
			b.pos[0] + sx * ahead + sz * side,
			race.at[1] + SURFACE + 0.05,
			b.pos[2] + sz * ahead - sx * side
		];
		b.wake.update(dt, at(-0.8, 0), b.yaw, power);
		if (b.speed < 1.2) return;
		for (const side of [-1, 1])
			if (Math.random() < dt * 45 * power)
				drops.spray(at(0.8, side * 0.35), 1, 0.4, 2.6 * power + 0.6, [
					sz * side * 1.9 + sx * b.speed * 0.5,
					-sx * side * 1.9 + sz * b.speed * 0.5
				]);
	}

	/** Over the winner's side of the home island. */
	function fireworks(race: Race, dt: number) {
		if ((bang -= dt) > 0) return;
		bang = 0.45 + Math.random() * 0.35;
		const [x0, y0, z0] = race.at;
		const lane = race.winner ?? 0;
		const colors = [palette.blocks[SIDE_COLORS[lane]], 0xffffff, [0xff7ab8, 0xffd23f][lane]];
		drops.firework(
			[
				x0 + 3.5 + lane * race.game.lane + (Math.random() - 0.5) * 13,
				y0 + 6.5 + Math.random() * 4,
				z0 + 20 + Math.random() * 4
			],
			colors
		);
	}

	return {
		group,
		/** Which blocks are drawn meanwhile: only the course, and the water is the sea's own. Null: all. */
		drawn() {
			const race = seen();
			if (!race) return null;
			const [x0, y0, z0] = race.at;
			const [width, { depth, lane }] = [widthOf(race.game), race.game];
			return (x: number, y: number, z: number) =>
				x >= x0 &&
				x < x0 + width &&
				z >= z0 &&
				z < z0 + depth &&
				y >= y0 &&
				blockAt(world, x, y, z) !== WATER &&
				!(x === x0 + lane && y === y0 && underPier(z - z0));
		},
		/** Once a frame. `feet`: where the child's own avatar is drawn. `aspect`: of the picture. */
		update(dt: number, feet: readonly number[], aspect = 1) {
			const race = seen();
			group.visible = Boolean(race);
			dusk += ((race?.step === 'over' ? 1 : 0) - dusk) * ease(race ? 1.2 : 4, dt);
			const fresh = race !== last;
			last = race;
			if (race) {
				const t = performance.now() / 1000;
				if (fresh) begin(race);
				water.update(t);
				islets.update(t);
				shore.update(t);
				for (const lane of boats.keys()) sail(race, lane, dt);
				logs.forEach((one, lane) => {
					const [x, y, z] = logAt(race, lane);
					const moved = (x - one.position.x) * (fresh ? 1 : ease(20, dt));
					one.position.set(one.position.x + moved, y + 0.85 + Math.sin(t * 2 + lane) * 0.05, z);
					one.rotation.x += moved * 2;
				});
				jassu.update(dt, t, race, fresh);
				if (race.step === 'over') fireworks(race, dt);
				rings.update(dt);
				drops.update(dt, race.at[1] + SURFACE - 0.1);
			}
			const from = courseView(world) ?? { at: [0, 0, 0], away: 9 };
			if (race && forTwo(race))
				ride.both(
					dt,
					from,
					boats.map((b) => b.pos),
					aspect
				);
			else ride.update(dt, from, feet, boats[0].speed);
		},
		/** Where the camera rides, once the race has begun. */
		view: ride.view,
		rush: () => 0,
		/** How far the sky is towards the sunset. */
		evening: () => (dusk > 0.01 ? dusk : 0),
		/** The world's events from this frame: bumps splash. */
		changed(events: GameEvent[]) {
			const race = seen();
			if (!race) return;
			for (const e of events) {
				if (e.t !== 'raceBump') continue;
				const at = runner(race, e.lane);
				const splash: V = [at[0], race.at[1] + SURFACE + 0.04, at[2]];
				rings.splash(splash);
				drops.spray(splash, 36, 3, 5);
				if (e.by === 'jassu') jassu.caught();
			}
		}
	};
}
