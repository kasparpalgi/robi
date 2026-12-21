import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import type { Renderer } from '#lib/render/scene.ts';
import type { RobotId, Rot, Vec3 } from '#lib/shared/save.ts';
import { apply } from '#lib/sim/commands.ts';
import { cellOf } from '#lib/sim/path.ts';
import { ideas, type Idea } from '#lib/sim/robots/ideas.ts';
import { answerOf, taskFor, type Order } from '#lib/sim/robots/menu.ts';
import { findSite, planAt, siteOf } from '#lib/sim/robots/site.ts';
import { checkSite, type Task } from '#lib/sim/robots/validate.ts';
import type { World } from '#lib/sim/world.ts';

const AHEAD = 7; // blocks in front of the avatar, where a job goes when nobody says where
const WATCH = 14; // a build further away than this: the avatar walks over to see it

/**
 * Orders for the robots: the command builder and the idea cards fill `view.order`, and a build then
 * waits in `view.placing` until the child has chosen its spot. Every order is a sim command.
 */
export function createOrderTool(world: World, renderer: Renderer) {
	let shown = '';
	const give = (robot: RobotId, task: Task) => apply(world, { t: 'assignTask', robot, task }).ok;
	const ahead = (): Vec3 => {
		const [x, y, z] = cellOf(world.player.pos);
		const [fx, fz] = renderer.camera.forward();
		return [x + Math.round(fx * AHEAD), y, z + Math.round(fz * AHEAD)];
	};
	const site = () => {
		const p = view.placing;
		return p && planAt(world, p.thing, p.cell, p.rot, p.params);
	};

	/** The command builder, with a robot chosen already. */
	function open(robot: RobotId) {
		closePanels();
		view.order = { robot, job: null, thing: null, near: null, params: {} };
	}

	return {
		open,
		/** ✔ under the finished sentence: a build shows where it will stand, any other job starts. */
		start(order: Order) {
			const near = view.order?.near ?? ahead();
			const params = { ...view.order?.params };
			closePanels();
			if (order.job === 'build' && order.thing) {
				const cell = findSite(world, order.thing, near, params);
				if (!cell) return voice.say('kopp.noRoom');
				view.placing = { thing: order.thing, params, cell, rot: 0, ok: true };
				return voice.say('kopp.preview');
			}
			const task = taskFor(world, order, near);
			if (typeof task === 'string') return voice.say(task);
			voice.say(give(order.robot, task) ? answerOf(order) : `${order.robot}.failed`);
		},
		/** A picture card of the intro: Kopp builds it in front of the child at once. */
		buildNow(blueprint: string) {
			const at = findSite(world, blueprint, ahead());
			if (at && give('kopp', { cap: 'build', args: { blueprint, params: {}, at } })) return;
			sfx.nope();
			voice.say('kopp.noRoom');
		},
		/** A tap on the ground moves the see-through build there. */
		move(x: number, y: number) {
			const hit = renderer.aim(x, y);
			if (!hit || !view.placing) return;
			view.placing.cell = hit.block.map((v, i) => v + hit.normal[i]) as unknown as Vec3;
			sfx.tap();
		},
		turn() {
			if (view.placing) view.placing.rot = ((view.placing.rot + 1) % 4) as Rot;
		},
		/** ✔ under the see-through build: Kopp starts. */
		build() {
			const here = site();
			if (!view.placing || !here) return;
			const { thing: blueprint, rot } = view.placing;
			const params = { ...view.placing.params };
			if (!give('kopp', { cap: 'build', args: { blueprint, params, at: here.at, rot } })) {
				sfx.nope();
				return voice.say('kopp.noRoom');
			}
			view.placing = null;
			const [x, y, z] = siteOf(here.plan.box).stand;
			const [px, , pz] = world.player.pos;
			if (Math.hypot(x - px, z - pz) > WATCH) apply(world, { t: 'walkTo', at: [x, y, z + 3] });
		},
		/** 💡: three things the island could use now. */
		think() {
			const open = view.ideas;
			closePanels();
			if (!open) view.ideas = ideas(world).slice(0, 3);
		},
		/** An idea card: the builder with everything filled in, or an object in the child's hand. */
		pick({ task, near }: Idea) {
			closePanels();
			if ('place' in task) {
				view.tool = 'object';
				view.defId = task.place;
				return;
			}
			const thing = task.job === 'water' ? null : task.thing;
			const params = ('params' in task && task.params) || {};
			view.order = { robot: task.robot, job: task.job, thing, near, params };
		},
		/** Once a frame: draws the see-through build when it has changed. */
		frame() {
			const p = view.placing;
			const key = p ? [p.thing, p.cell, p.rot].join() : '';
			if (key === shown) return;
			shown = key;
			const plan = site()?.plan ?? null;
			if (p && plan) p.ok = !checkSite(world, plan);
			renderer.plan(plan, p?.ok ?? true);
		}
	};
}
