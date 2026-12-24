import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { WISH, closePanels, view } from '#lib/game.svelte.ts';
import { act, me, myPlayer } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import type { Plan } from '#lib/shared/plan.ts';
import type { RobotId, Rot, Vec3 } from '#lib/shared/save.ts';
import { cellOf } from '#lib/sim/path.ts';
import { ideas, type Idea } from '#lib/sim/robots/ideas.ts';
import type { HeardOrder } from '#lib/sim/robots/hear.ts';
import { answerOf, sentenceOf, taskFor, type Order } from '#lib/sim/robots/menu.ts';
import { buildOf, smaller } from '#lib/sim/robots/planToJobs.ts';
import { findPlanSite, findSite, planAt, siteOf } from '#lib/sim/robots/site.ts';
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
	let wish: ReturnType<typeof findPlanSite> = null; // the AI plan's build that waits for ✔
	let wished: Parameters<typeof findPlanSite>[1] | null = null; // and what it is made of
	const give = (robot: RobotId, task: Task, then?: (ok: boolean) => void) =>
		act(world, { t: 'assignTask', robot, task }, ({ ok }) => then?.(ok));
	const ahead = (): Vec3 => {
		const [x, y, z] = cellOf(myPlayer(world).pos);
		const [fx, fz] = renderer.camera.forward();
		return [x + Math.round(fx * AHEAD), y, z + Math.round(fz * AHEAD)];
	};
	/** The build that waits for ✔: its shape in the world, and the task that builds it. */
	const site = () => {
		const p = view.placing;
		if (!p || p.thing === WISH) return p && wish;
		const params = { ...p.params };
		const here = planAt(world, p.thing, p.cell, p.rot, params);
		const args = { blueprint: p.thing, params, at: here?.at, rot: p.rot };
		return here && { plan: here.plan, task: { cap: 'build', args } };
	};
	/** An AI plan's build at the free spot nearest to `near`. */
	const placeWish = (near: Vec3) => {
		const found = wished && findPlanSite(world, wished, near);
		if (!found) return false;
		wish = found;
		shown = ''; // draw it, even when it stands where the last one did
		const { min, max } = found.plan.box;
		const cell = [0, 1, 2].map((i) => Math.floor((min[i] + max[i]) / 2)) as Vec3;
		view.placing = { thing: WISH, params: {}, cell, rot: 0, ok: true };
		return true;
	};

	/** The command builder, with a robot chosen already. */
	function open(robot: RobotId) {
		closePanels();
		view.order = { robot, job: null, thing: null, near: null, params: {} };
	}

	return {
		open,
		ahead,
		/** Reads back what was heard, as pictures and a sentence. */
		show(order: HeardOrder) {
			closePanels();
			if (order.job === 'help' && !view.helpers.includes(order.robot) && view.helpers.length)
				order = { ...order, robot: view.helpers[0] }; // Kopp builds: another robot helps
			view.order = { ...order, near: null };
			if (!order.thing && order.job === 'explore') return voice.say('jobs.explore'); // where to?
			voice.say(sentenceOf(order));
			voice.say('kopp.gotIt', 'kopp', true);
		},
		/** An AI plan's build, see-through in front of the child. "smaller": only some of it fits. */
		place(plan: Plan) {
			closePanels();
			const whole = buildOf(plan);
			for (const [i, build] of [whole, ...smaller(whole)].entries()) {
				wished = build;
				if (placeWish(ahead())) return i === 0 || ('smaller' as const);
			}
			return false;
		},
		/** A robot waits for the AI's answer. For a wish, Kopp sets off to where it will build. */
		thinking(robot: RobotId | null, wish = false) {
			if (robot && !view.thinking) voice.say(`${robot}.thinking`, robot, true);
			view.thinking = robot;
			if (robot) closePanels();
			const kopp = world.robots.find((r) => r.id === 'kopp');
			if (wish && kopp?.queue.every((j) => j.source !== 'child'))
				give('kopp', { cap: 'move', args: { to: ahead() } });
		},
		/** ✔ under the finished sentence: a build shows where it will stand, any other job starts. */
		start(order: Order) {
			const near = view.order?.near ?? ahead();
			const count = view.order?.count ?? 1;
			const params = { ...view.order?.params };
			closePanels();
			if (order.job === 'build' && order.thing) {
				const cell = findSite(world, order.thing, near, params);
				if (!cell) return voice.say('kopp.noRoom');
				view.placing = { thing: order.thing, params, cell, rot: 0, ok: true };
				return voice.say('kopp.preview');
			}
			const task = taskFor(world, order, near, me);
			if (typeof task === 'string') return voice.say(task);
			give(order.robot, task, (ok) => voice.say(ok ? answerOf(order) : `${order.robot}.failed`));
			// "Kolm puud": the others go a few steps to the side.
			for (let i = 1; i < Math.min(count, 5) && order.thing !== 'carrot'; i++) {
				const next = taskFor(world, order, [near[0] + 3 * i, near[1], near[2]], me);
				if (typeof next !== 'string') give(order.robot, next);
			}
		},
		/** A picture card of the intro: Kopp builds it in front of the child at once. */
		buildNow(blueprint: string) {
			const at = findSite(world, blueprint, ahead());
			const noRoom = () => (sfx.nope(), voice.say('kopp.noRoom'));
			if (!at) return noRoom();
			const task = { cap: 'build', args: { blueprint, params: {}, at } };
			give('kopp', task, (ok) => ok || noRoom());
		},
		/** A tap on the ground moves the see-through build there. */
		move(x: number, y: number) {
			const hit = renderer.aim(x, y);
			if (!hit || !view.placing) return;
			const cell = hit.block.map((v, i) => v + hit.normal[i]) as unknown as Vec3;
			if (view.placing.thing !== WISH) view.placing.cell = cell;
			else if (!placeWish(cell)) return sfx.nope();
			sfx.tap();
		},
		turn() {
			if (view.placing) view.placing.rot = ((view.placing.rot + 1) % 4) as Rot;
		},
		/** ✔ under the see-through build: Kopp starts. */
		build() {
			const here = site();
			if (!here) return;
			const placing = view.placing;
			give('kopp', here.task, (ok) => {
				if (!ok) {
					sfx.nope();
					return voice.say('kopp.noRoom');
				}
				if (view.placing === placing) view.placing = null;
				const [x, y, z] = siteOf(here.plan.box).stand;
				const [px, , pz] = myPlayer(world).pos;
				if (Math.hypot(x - px, z - pz) > WATCH) act(world, { t: 'walkTo', at: [x, y, z + 3] });
			});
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
