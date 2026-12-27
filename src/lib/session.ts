import { voice } from '#lib/audio/voice.ts';
import { view } from '#lib/game.svelte.ts';
import { canListen } from '#lib/input/mic.ts';
import { act, me, myPlayer } from '#lib/me.ts';
import { getPlay, startClock, tell, type PlayInfo } from '#lib/play-clock.ts';
import { getLearning } from '#lib/learning-client.ts';
import { knowNames } from '#lib/names.ts';
import { startGame, type Game } from '#lib/play.ts';
import { openIsland, type OpenIsland } from '#lib/open-island.ts';
import { FIRST, type Child } from '#lib/shared/profile.ts';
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
export interface Who {
	children: Child[];
	choose(id: string): void;
}

interface Page {
	open: OpenIsland;
	together: Together;
	who: string; // the child whose letters and stars these are
	face: Child; // the one that was chosen at the start
}

/** What the page shows around the game. */
export interface SessionUi {
	game(game: Game): void;
	/** The faces of the children who can play are up until one is chosen (null). */
	who(faces: Who | null): void;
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

	/** One tap on a face says who plays. One whose time is up sleeps, and somebody else can still be chosen. */
	async function chosen({ children }: PlayInfo): Promise<Child> {
		for (;;) {
			const id = await new Promise<string>((choose) => ui.who({ children, choose }));
			children = (await getPlay())?.children ?? children; // the faces may have been up since yesterday
			const child = children.find((c) => c.id === id);
			if (child && child.left > 0) return (ui.who(null), child);
			voice.say('kopp.goodnight');
		}
	}

	/** The avatar first, when the intro starts with it, then the game. */
	async function begin(world: World, { open, together, who, face }: Partial<Page> = {}) {
		if (face) act(world, { t: 'chooseAvatar', look: face.look, color: face.color });
		else if ((world.intro?.step === 'avatar' && me === P1) || view.visitor)
			act(world, { t: 'chooseAvatar', ...(await picked()) });
		const game = startGame(canvas, world, params, open, together, who);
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
		view.ai = play?.ai ?? params.has('ai'); // a test answers for the AI itself
		const several = play !== null && play.children.length > 1;
		const child = several ? await chosen(play) : play?.children[0];
		if (gone) return;
		if (child && child.left <= 0) return ui.photos([]);
		view.raceLevel = child?.raceLevel ?? 0;
		view.reading = child?.reading ?? params.has('reading');
		view.maker = child ? child.maker && play!.maker : test && params.has('maker');
		// A letter that can't be heard is not asked, and the fixed world of the tests forgets the answers.
		const letters = view.reading && play?.tts !== false;
		view.learning = letters && fixed ? {} : null;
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
		if (view.visitor) view.ai = view.mic = view.maker = false;
		// Where nobody has chosen a face, the child is the first player, and anybody else has no letters, stars or time limit.
		const own = !view.visitor && (several || (together?.me ?? P1) === P1);
		const who = own ? (child?.id ?? FIRST) : undefined;
		if (who && letters) view.learning = await getLearning(who);
		const face = several ? child : undefined;
		const comes = async () => face ?? (me === P1 ? null : picked()); // the first player has an avatar already
		const busy = (b: boolean) => (view.saving = b);
		const open = await openIsland(id, { busy, face: comes }, together);
		if (gone) return open.stop();
		const { world } = open;
		if (own && child) ({ challenge: world.challenge, garage: world.garage } = child);
		if (!open.joined) {
			if (!test || params.has('life') || intro) wake(world, play?.calm);
			if (!intro || view.visitor) world.intro = null;
			else if (open.fresh) beginIntro(world);
			open.open();
		}
		const game = await begin(world, { open, together, who, face });
		if (gone) return (game.stop(), open.stop());
		const { look, color } = myPlayer(world).avatar;
		const names = play?.children ?? [];
		knowNames(own && child ? [...names, { look, color, name: child.name }] : names);
		if (own && child && (look !== child.look || color !== child.color))
			void tell(child.id, { face: { look, color } }); // for when there are more faces to choose from
		const dusk = () => (game.renderer.sunset(), voice.say('kopp.sunset'));
		const end = async () => {
			const pictures = await game.goodnight();
			await open.saver.flush();
			stop();
			stop = () => {};
			ui.photos(pictures);
		};
		const speed = Number(params.get('clock')) || 1;
		const stopClock = own && child ? startClock(child, { dusk, end }, speed) : () => {};
		stop = () => (game.stop(), stopClock(), open.stop());
	}
	void run();

	return () => {
		gone = true;
		stop();
	};
}
