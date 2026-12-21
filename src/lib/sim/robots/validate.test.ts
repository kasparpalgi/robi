import { describe, expect, it } from 'vitest';
import { apply } from '../commands.ts';
import { hashWorld } from '../serialize.ts';
import { flatWorld } from '../testing.ts';
import { drainEvents } from '../world.ts';
import { validate } from './validate.ts';

const house = (params: object = {}, at = [10, 1, 10]) => ({
	cap: 'build',
	args: { blueprint: 'house', params, at }
});

describe('a task for a robot', () => {
	it.each([
		[
			'an unknown template',
			'kopp',
			{ cap: 'build', args: { blueprint: 'spaceship', at: [10, 1, 10] } },
			'unknownTemplate'
		],
		['an over-size build', 'kopp', house({ w: 40 }), 'badParams'],
		[
			'a build too tall for the sky',
			'kopp',
			{ cap: 'build', args: { blueprint: 'tower', params: { height: 20 }, at: [10, 20, 10] } },
			'outOfBounds'
		],
		[
			'a capability the robot lacks',
			'kopp',
			{ cap: 'plant', args: { what: 'flower', at: [5, 1, 5] } },
			'cannot'
		],
		['building, for Tilk', 'tilk', house(), 'cannot'],
		['an unknown capability', 'kopp', { cap: 'fly', args: {} }, 'unknownCap'],
		['an unknown robot', 'vidin', house(), 'unknownRobot'],
		['a capability that comes later', 'tilk', { cap: 'harvest', args: {} }, 'notYet'],
		['arguments of the wrong shape', 'kopp', { cap: 'move', args: { to: 'there' } }, 'badArgs'],
		['a walk off the map', 'piilu', { cap: 'explore', args: { to: [99, 1, 5] } }, 'outOfBounds']
	])('is refused for %s, and nothing changes', (_, robot, task, reason) => {
		const world = flatWorld();
		const before = hashWorld(world);
		expect(apply(world, { t: 'assignTask', robot, task })).toEqual({ ok: false, reason });
		expect(hashWorld(world)).toBe(before);
		expect(world.robots.every((r) => r.queue.length === 0)).toBe(true);
		expect(drainEvents(world)).toEqual([]);
		expect(world.undo).toEqual([]);
	});

	it('is refused where something is in the way', () => {
		const world = flatWorld();
		apply(world, { t: 'placeBlock', at: [12, 2, 10], block: 1 });
		expect(validate(world, 'kopp', house())).toBe('noRoom');
		apply(world, { t: 'undo' });
		apply(world, { t: 'placeObject', def: 'rock', at: [10, 1, 12], rot: 0, size: 'M', colors: [] });
		expect(validate(world, 'kopp', house())).toBe('noRoom');
		expect(validate(world, 'kopp', house({}, [30, 1, 30]))).toMatchObject({ cap: 'build' });
	});

	it('is accepted when the robot can do it', () => {
		const world = flatWorld();
		expect(validate(world, 'piilu', { cap: 'explore', args: { to: [5, 1, 5] } })).toMatchObject({
			cap: 'explore',
			args: { to: [5, 1, 5] }
		});
		expect(validate(world, 'kopp', { cap: 'talk', args: { line: 'kopp.greet1' } })).toMatchObject({
			cap: 'talk'
		});
		expect(validate(world, 'kopp', { cap: 'talk', args: { line: 'alert(1)' } })).toBe('badArgs');
	});
});
