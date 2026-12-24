import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import type { createLetterTool } from '#lib/input/letterTool.ts';
import type { createObjectTool } from '#lib/input/objectTool.ts';
import type { createWish } from '#lib/input/wish.ts';
import { act } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import type { Saver } from '#lib/save-client.ts';
import type { Command, Result } from '#lib/sim/commands.ts';
import type { World } from '#lib/sim/world.ts';

/** `window.robi` on a `?test` page: the end-to-end tests look at the world and ask what a tap would pick. */
export function exposeRobi(
	world: World,
	renderer: Renderer,
	tool: ReturnType<typeof createObjectTool>,
	wishes: ReturnType<typeof createWish>,
	letters: ReturnType<typeof createLetterTool>,
	tapped: string[],
	saver?: Saver
) {
	Object.assign(window, {
		robi: {
			world,
			renderer,
			tapped,
			view,
			deselect: () => tool.select(null),
			tapObject: (id: string) => tool.tapObject(id),
			/** The answer, or on a shared island a promise of it. */
			apply(cmd: Command) {
				let answer: Result | undefined;
				const later = new Promise<Result>((done) =>
					act(world, cmd, (result) => done((answer = result)))
				);
				return answer ?? later;
			},
			say: voice.say,
			wish: wishes.ask,
			askLetter: letters.ask,
			save: () => saver?.flush()
		}
	});
}
