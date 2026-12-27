import { beforeEach, expect, it, vi } from 'vitest';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { tell } from '#lib/play-clock.ts';
import { createWorld } from '#lib/sim/island.ts';
import { startRace } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { createGarageTool } from './garageTool.ts';

vi.mock('#lib/play-clock.ts', () => ({ tell: vi.fn() }));
vi.mock('#lib/audio/voice.ts', () => ({ voice: { say: vi.fn() } }));

const world = () => {
	const w = createWorld(1);
	spawnRobots(w);
	return w;
};
beforeEach(() => {
	vi.clearAllMocks();
	closePanels();
	view.raceLevel = 0;
});

it('keeps what the child has chosen, and says its name', () => {
	const w = world();
	const tool = createGarageTool(w, 'k2');
	tool.open();
	const car = { kind: 'racer', color: 9 } as const;
	tool.choose({ car }, 'cars.racer');
	tool.choose({ road: 'snow' }, 'roads.snow');
	expect(w.garage).toMatchObject({ car, road: 'snow', ghost: false });
	expect(view.garage).toMatchObject({ car, road: 'snow', runs: [] });
	expect(tell).toHaveBeenLastCalledWith('k2', { garage: { car, road: 'snow', ghost: false } });
	expect(voice.say).toHaveBeenLastCalledWith('roads.snow');
});

it('opens a car only with enough stars from the races', () => {
	const w = world();
	const tool = createGarageTool(w, 'k1');
	const fire = { car: { kind: 'fire', color: 0 } } as const;
	w.challenge.tower.won = 3;
	w.challenge.tag.won = 3; // tag is not a race
	tool.choose(fire, 'cars.fire');
	expect(w.garage.car.kind).toBe('buggy');
	expect(voice.say).toHaveBeenLastCalledWith('kopp.moreCars', 'kopp', true);
	expect(tell).not.toHaveBeenCalled();
	w.challenge.rally.won = 1;
	tool.choose(fire, 'cars.fire');
	expect(w.garage.car).toEqual(fire.car);
});

it('keeps a won run for its road and its stars. A guest’s is not written down', () => {
	const w = world();
	startRace(w, 'p1', 'rally', 1, undefined, undefined, 'desert');
	w.race!.run.push(40, 465, 40, 440);
	createGarageTool(w, 'k1').keep(1);
	const { run } = w.race!;
	expect(w.garage.best).toEqual({ desert: [[], run, []] });
	expect(tell).toHaveBeenCalledWith('k1', { ran: { road: 'desert', level: 1, run } });
	const guest = createGarageTool(w, undefined);
	guest.keep(1);
	view.raceLevel = 1;
	guest.open();
	expect(view.garage!.runs).toEqual(['desert']);
	guest.choose({ ghost: true }, 'ui.ghost');
	expect(w.garage.ghost).toBe(true);
	expect(tell).toHaveBeenCalledTimes(1);
});
