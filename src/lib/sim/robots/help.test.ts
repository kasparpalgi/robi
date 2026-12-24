import { describe, expect, it } from 'vitest';
import { P1 } from '#lib/shared/save.ts';
import { apply } from '../commands.ts';
import { load, toSave } from '../serialize.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { drainEvents, type World } from '../world.ts';
import { toHelp } from './help.ts';
import { taskFor } from './menu.ts';
import { ROBOT_IDS } from './walk.ts';

const build = (w: World, blueprint = 'house', at = [30, 1, 20]) =>
	apply(w, { t: 'assignTask', robot: 'kopp', task: { cap: 'build', args: { blueprint, at } } });
const help = (w: World, robot: 'kopp' | 'tilk' | 'piilu') => {
	const task = taskFor(w, { robot, job: 'help', thing: null }, [32, 1, 26], P1);
	return typeof task === 'string' ? task : apply(w, { t: 'assignTask', robot, task }).ok;
};
const helpers = (w: World) => ROBOT_IDS.filter((id) => toHelp(w, id));
const built = (w: World) => w.blocks.filter((b) => b >= 1 && b <= 48).length;
const busy = (w: World) => w.robots.some((r) => r.queue.length);
/** Runs until `done`. Returns how many ticks it took, and what was said. */
function run(w: World, done: (w: World) => boolean) {
	const said: string[] = [];
	let ticks = 0;
	for (; !done(w); ticks++) {
		expect(ticks).toBeLessThan(4000);
		step(w, TICK_SECONDS);
		for (const e of drainEvents(w)) if (e.t === 'robotSays') said.push(e.line);
	}
	return { ticks, said };
}
const whole = () => {
	const w = flatWorld();
	build(w);
	run(w, (w) => !busy(w));
	return w;
};

describe('help', () => {
	it('is not on offer when there is nothing to help with', () => {
		const w = flatWorld();
		expect(helpers(w)).toEqual([]);
		expect(help(w, 'tilk')).toBe('tilk.greet1');
		const task = { cap: 'help', args: { task: 'j1' } };
		expect(apply(w, { t: 'assignTask', robot: 'tilk', task })).toEqual({
			ok: false,
			reason: 'nothingToHelp'
		});
	});

	it('while Kopp builds: the others build beside it, faster, and Kopp says thanks', () => {
		const time = (who: ('tilk' | 'piilu')[]) => {
			const w = flatWorld();
			build(w);
			expect(helpers(w)).toEqual(['tilk', 'piilu']);
			for (const id of who) expect(help(w, id)).toBe(true);
			expect(helpers(w)).toEqual(['tilk', 'piilu'].filter((id) => !who.includes(id as 'tilk')));
			run(w, (w) => built(w) > 0);
			const { ticks, said } = run(w, (w) => !w.robots[0].queue.length);
			expect(said.includes('kopp.thanks')).toBe(who.length > 0);
			expect(said).toContain('kopp.halfway');
			run(w, (w) => !busy(w));
			expect(w.blocks).toEqual(whole().blocks);
			apply(w, { t: 'undo' });
			expect(built(w)).toBe(0);
			return ticks;
		};
		const alone = time([]);
		const two = time(['tilk']);
		expect(two).toBeLessThan(alone * 0.7);
		expect(time(['tilk', 'piilu'])).toBeLessThan(two);
	});

	it.each(ROBOT_IDS)(
		'after ✋, %s brings the team back to finish it, also after a reload',
		(id) => {
			let w = flatWorld();
			build(w);
			run(w, (w) => built(w) >= 30);
			apply(w, { t: 'stopRobots' });
			apply(w, {
				t: 'assignTask',
				robot: 'kopp',
				task: { cap: 'move', args: { to: [10, 1, 50] } }
			});
			run(w, (w) => !busy(w));
			w = load(JSON.parse(JSON.stringify(toSave(w, ''))));
			expect(helpers(w)).toEqual([...ROBOT_IDS]);
			expect(help(w, id)).toBe(true);
			const before = built(w);
			run(w, (w) => built(w) > before);
			const at = w.robots.filter((r) => r.activity === 'working').map((r) => r.id);
			expect(at).toEqual(id === 'kopp' ? ['kopp'] : ['kopp', id]); // it waits for the helper
			expect(w.robots[0].pos).toEqual([30.5, 1, 27.5]); // and Kopp has walked back
			run(w, (w) => !busy(w));
			expect(w.blocks).toEqual(whole().blocks);
			expect([...w.objects.values()].some((o) => o.defId === 'flower')).toBe(true);
			expect(helpers(w)).toEqual([]);
			apply(w, { t: 'undo' });
			expect(built(w)).toBe(0);
		}
	);

	it('is gone when ↶ takes the half-built one away', () => {
		const w = flatWorld();
		build(w);
		run(w, (w) => built(w) >= 30);
		apply(w, { t: 'stopRobots' });
		apply(w, { t: 'undo' });
		expect(helpers(w)).toEqual([]);
	});

	it('never holds up the next build', () => {
		const w = flatWorld();
		build(w);
		run(w, (w) => built(w) >= 30);
		apply(w, { t: 'stopRobots' });
		build(w, 'tower', [10, 1, 40]); // Kopp now waits for Piilu's blocks
		run(w, (w) => built(w) > 200 || w.robots[0].queue[0].step > 0);
		apply(w, { t: 'stopRobots' }); // the newest half-built one is the one to finish
		expect(help(w, 'piilu')).toBe(true);
		build(w, 'pool', [45, 1, 40]);
		expect(help(w, 'tilk')).toBe(true);
		run(w, (w) => !busy(w));
	});
});
