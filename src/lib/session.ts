import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import { canListen } from '#lib/input/mic.ts';
import { act, me } from '#lib/me.ts';
import { getPlay, startClock } from '#lib/play-clock.ts';
import { getLearning } from '#lib/learning-client.ts';
import { startGame, type Game } from '#lib/play.ts';
import { openIsland, type OpenIsland } from '#lib/open-island.ts';
import { P1 } from '#lib/shared/save.ts';
import { createWorld } from '#lib/sim/island.ts';
import { wake } from '#lib/sim/life.ts';
import { beginIntro } from '#lib/sim/onboarding.ts';
import type { World } from '#lib/sim/world.ts';
import { joinTogether, type Together } from '#lib/together.ts';

// The end-to-end tests use a fixed world that is never saved, unless the address names a `world`.
// Nothing moves there by itself unless it says `life`, and the intro plays only with `intro`.
const TEST_SEED = 2026;

export type Pick = (look: number, color: number) => void;

/** What the page shows around the game. */
export interface SessionUi {
	game(game: Game): void;
	/** The avatar picker is up until the child has chosen (null). */
	picking(pick: Pick | null): void;
	/** The end of the session: today's builds. */
	photos(pictures: string[]): void;
}

/** One session: the time limit, the world, the intro, the game and the good night. Returns its stop. */
export function startSession(canvas: HTMLCanvasElement, params: URLSearchParams, ui: SessionUi) {
	let gone = false;
	let stop = () => {};

	async function picked() {
		const avatar = await new Promise<{ look: number; color: number }>((done) =>
			ui.picking((look, color) => done({ look, color }))
		);
		ui.picking(null);
		return avatar;
	}

	/** The avatar first, when the intro starts with it, then the game. */
	async function begin(world: World, open?: OpenIsland, together?: Together) {
		if ((world.intro?.step === 'avatar' && me === P1) || view.visitor)
			act(world, { t: 'chooseAvatar', ...(await picked()) });
		const game = startGame(canvas, world, params, open, together);
		ui.game(game);
		if (view.visitor) voice.say('kopp.visitor');
		if (world.intro?.step === 'hello' && me === P1) game.renderer.flyIn();
		return game;
	}

	async function run() {
		const name = params.get('world');
		const test = params.has('test');
		const fixed = test && !name;
		// The parent's time limit. The tests skip it, unless they set `clock`.
		const play = fixed || (test && !params.has('clock')) ? null : await getPlay();
		if (gone) return;
		voice.enable(play?.tts ?? true);
		view.mic = Boolean(play?.stt) && canListen();
		view.raceLevel = play?.raceLevel ?? 0;
		view.reading = play?.reading ?? params.has('reading');
		// A letter that can't be heard is not asked, and the fixed world of the tests forgets the answers.
		const letters = view.reading && play?.tts !== false;
		view.learning = !letters ? null : fixed ? {} : await getLearning();
		if (gone) return;
		view.ai = play?.ai ?? params.has('ai'); // a test answers for the AI itself
		if (play && play.left <= 0) return ui.photos([]);
		const intro = !test || params.has('intro');
		if (fixed) {
			const world = createWorld(TEST_SEED);
			if (params.has('life') || intro) wake(world);
			if (intro) beginIntro(world);
			stop = (await begin(world)).stop;
			if (gone) stop();
			return;
		}
		const id = name ?? play?.world ?? 'main';
		const together =
			!test || params.has('together')
				? await joinTogether(id, test && params.has('visit'))
				: undefined;
		const role = together?.role();
		view.visitor = role === 'visitor';
		if (view.visitor) [view.ai, view.mic] = [false, false];
		// The letters and the time limit are the child's, and the child is the first player.
		const child = !view.visitor && (together?.me ?? P1) === P1;
		if (!child) view.learning = null;
		const busy = (b: boolean) => (view.saving = b);
		const open = await openIsland(id, { busy, picked }, together);
		if (gone) return open.stop();
		const { world } = open;
		if (!open.joined) {
			if (!test || params.has('life') || intro) wake(world, play?.calm);
			if (!intro || view.visitor) world.intro = null;
			else if (open.fresh) beginIntro(world);
			open.open();
		}
		const game = await begin(world, open, together);
		if (gone) return (game.stop(), open.stop());
		const dusk = () => (game.renderer.sunset(), voice.say('kopp.sunset'));
		const end = async () => {
			const pictures = await game.goodnight();
			await open.saver.flush();
			stop();
			stop = () => {};
			ui.photos(pictures);
		};
		const speed = Number(params.get('clock')) || 1;
		const stopClock = play && child ? startClock(play.left, { dusk, end }, speed) : () => {};
		stop = () => (game.stop(), stopClock(), open.stop());
	}
	void run();

	return () => {
		gone = true;
		stop();
	};
}
