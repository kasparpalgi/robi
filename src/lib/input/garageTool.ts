import { voice } from '#lib/audio/voice.ts';
import { sfx } from '#lib/audio/sfx.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { tell } from '#lib/play-clock.ts';
import { RoadKind, STARS, keepBest, type Garage } from '#lib/shared/garage.ts';
import { starsIn } from '#lib/sim/challenge.ts';
import type { World } from '#lib/sim/world.ts';

/**
 * The garage before the rally (ui/GarageCard.svelte): the car, its colour, the road, and whether the own best run drives along.
 * It is written down for the child `who`, and a guest's is forgotten.
 */
export function createGarageTool(world: World, who: string | undefined) {
	function show() {
		const { car, road, ghost, best } = world.garage;
		const runs = RoadKind.options.filter((road) => best[road]?.[view.raceLevel].length);
		view.garage = { car: { ...car }, road, ghost, stars: starsIn(world.challenge), runs };
	}
	return {
		open() {
			closePanels();
			show();
			voice.say('kopp.garage', 'kopp', true);
		},
		/** Another car, colour or road. A car that is still shut says what it needs. */
		choose(change: Partial<Omit<Garage, 'best'>>, says: string) {
			if (change.car && STARS[change.car.kind] > starsIn(world.challenge)) {
				sfx.nope();
				return voice.say('kopp.moreCars', 'kopp', true);
			}
			Object.assign(world.garage, change);
			const { car, road, ghost } = world.garage;
			if (who) void tell(who, { garage: { car, road, ghost } });
			sfx.pop();
			voice.say(says);
			show();
		},
		/** The child has won: this may be its best run on that road. */
		keep(level: number) {
			const { road, run } = world.race!;
			keepBest(world.garage, road, level, run);
			if (who) void tell(who, { ran: { road, level, run } });
		}
	};
}
