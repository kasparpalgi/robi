<script lang="ts">
	import { sfx } from '#lib/audio/sfx.ts';
	import { voice } from '#lib/audio/voice.ts';
	import { buildCommand, inReach, targetCell } from '#lib/input/build.ts';
	import { closePanels, shown, syncView, view } from '#lib/game.svelte.ts';
	import { getPlay, startClock } from '#lib/play-clock.ts';
	import { openWorld, type Saver } from '#lib/save-client.ts';
	import { createKeys } from '#lib/input/keys.ts';
	import { canListen } from '#lib/input/mic.ts';
	import { createObjectTool, type RingButton } from '#lib/input/objectTool.ts';
	import { createOrderTool } from '#lib/input/orderTool.ts';
	import { createWish, takeWish } from '#lib/input/wish.ts';
	import { createPointer } from '#lib/input/pointer.ts';
	import { steerCommand } from '#lib/input/steer.ts';
	import { isTouchDevice, touch } from '#lib/input/touch.ts';
	import { palette } from '#lib/render/palette.ts';
	import { createMarks } from '#lib/render/marks.ts';
	import { createRenderer } from '#lib/render/scene.ts';
	import { renderThumbnails } from '#lib/render/thumbnails.ts';
	import { apply, type Command } from '#lib/sim/commands.ts';
	import { createDiary } from '#lib/sim/diary.ts';
	import { createWorld } from '#lib/sim/island.ts';
	import { wake } from '#lib/sim/life.ts';
	import { beginIntro } from '#lib/sim/onboarding.ts';
	import { step } from '#lib/sim/tick.ts';
	import { drainEvents, type World } from '#lib/sim/world.ts';
	import BuildBar from '#lib/ui/BuildBar.svelte';
	import Catalog from '#lib/ui/Catalog.svelte';
	import ObjectRing from '#lib/ui/ObjectRing.svelte';
	import Hud from '#lib/ui/Hud.svelte';
	import Fps from '#lib/ui/Fps.svelte';
	import Joystick from '#lib/ui/Joystick.svelte';
	import Speech from '#lib/ui/Speech.svelte';
	import SaveIcon from '#lib/ui/SaveIcon.svelte';
	import Gear from '#lib/ui/Gear.svelte';
	import CommandBuilder from '#lib/ui/CommandBuilder.svelte';
	import IdeaCards from '#lib/ui/IdeaCards.svelte';
	import PreviewControls from '#lib/ui/PreviewControls.svelte';
	import RobotBar from '#lib/ui/RobotBar.svelte';
	import AvatarPicker from '#lib/ui/AvatarPicker.svelte';
	import Onboarding from '#lib/ui/Onboarding.svelte';
	import TalkButton from '#lib/ui/TalkButton.svelte';
	import ThinkingBubble from '#lib/ui/ThinkingBubble.svelte';
	import WishCard from '#lib/ui/WishCard.svelte';
	import SessionEnd from '#lib/ui/SessionEnd.svelte';

	// The end-to-end tests use a fixed world that is never saved, unless the address names a `world`.
	// Nothing moves there by itself unless it says `life`, and the intro plays only with `intro`.
	const TEST_SEED = 2026;

	let canvas: HTMLCanvasElement;
	let touchScreen = $state(false);
	let showFps = $state(false);
	let undo = $state(() => {});
	let stopRobots = $state(() => {});
	let orders = $state.raw<ReturnType<typeof createOrderTool> | null>(null);
	let wishes = $state.raw<ReturnType<typeof createWish> | null>(null);
	let press = $state((_: RingButton) => {});
	let photos = $state<string[] | null>(null); // the end of the session: today's builds
	let picking = $state<((look: number, color: number) => void) | null>(null); // the avatar picker is up
	let where = $state((_: string): [number, number] | null => null);

	$effect(() => {
		touchScreen = isTouchDevice();
		const params = new URLSearchParams(location.search);
		showFps = params.has('fps');
		let gone = false;
		let stop = () => {};
		(async () => {
			const name = params.get('world');
			const fixed = params.has('test') && !name;
			// The parent's time limit. The tests skip it, unless they set `clock`.
			const play = fixed || (params.has('test') && !params.has('clock')) ? null : await getPlay();
			if (gone) return;
			voice.enable(play?.tts ?? true);
			view.mic = Boolean(play?.stt) && canListen();
			view.ai = play?.ai ?? params.has('ai'); // a test answers for the AI itself
			if (play && play.left <= 0) {
				photos = [];
				return;
			}
			const intro = !params.has('test') || params.has('intro');
			if (fixed) {
				const world = createWorld(TEST_SEED);
				if (params.has('life') || intro) wake(world);
				if (intro) beginIntro(world);
				const game = await begin(world, params);
				stop = game.stop;
				if (gone) stop();
				return;
			}
			const { world, saver, fresh } = await openWorld(
				name ?? play?.world ?? 'main',
				(b) => (view.saving = b)
			);
			if (gone) return saver.stop();
			if (!params.has('test') || params.has('life') || intro) wake(world, play?.calm);
			if (!intro) world.intro = null;
			else if (fresh) beginIntro(world);
			const game = await begin(world, params, saver);
			if (gone) return (game.stop(), saver.stop());
			const stopClock = play
				? startClock(
						play.left,
						{
							dusk: () => (game.renderer.sunset(), voice.say('kopp.sunset')),
							end: async () => {
								const pictures = await game.goodnight();
								await saver.flush();
								stop();
								stop = () => {};
								photos = pictures;
							}
						},
						Number(params.get('clock')) || 1
					)
				: () => {};
			stop = () => (game.stop(), stopClock(), saver.stop());
		})();
		return () => {
			gone = true;
			stop();
		};
	});

	/** The AI rests: the robot says so, and 💡 shows what the robots can do without it. */
	function notNow(line: string) {
		voice.say(line, 'kopp', true);
		orders?.think();
	}

	/** The avatar first, when the intro starts with it, then the game. */
	async function begin(world: World, params: URLSearchParams, saver?: Saver) {
		if (world.intro?.step === 'avatar') {
			const [look, color] = await new Promise<[number, number]>(
				(done) => (picking = (look, color) => done([look, color]))
			);
			picking = null;
			apply(world, { t: 'chooseAvatar', look, color });
		}
		const game = start(world, params, saver);
		if (world.intro?.step === 'hello') game.renderer.flyIn();
		return game;
	}

	function start(world: World, params: URLSearchParams, saver?: Saver) {
		const keys = createKeys();
		const diary = createDiary();
		undo = () => {
			if (apply(world, { t: 'undo' }).ok) sfx.rewind();
		};
		stopRobots = () => apply(world, { t: 'stopRobots' });
		let steering = false;
		const tapped: string[] = []; // for the end-to-end tests
		let tool: ReturnType<typeof createObjectTool>;
		const renderer = createRenderer(canvas, world, (dt) => {
			// Held keys and the stick, once a frame; a quiet frame after they let go stops the avatar.
			const cmd = steerCommand(keys.read(), touch, renderer.camera.forward());
			const active = cmd.x !== 0 || cmd.z !== 0 || cmd.jump;
			if (active || steering) apply(world, cmd);
			steering = active;
			step(world, dt);
			const events = drainEvents(world);
			renderer.changed(events);
			diary.saw(events);
			for (const e of events) {
				if (e.t === 'robotSays') {
					voice.say(e.line);
					if (e.line.includes('.mem')) wishes?.recalled();
				}
				if (e.t === 'buildRow') sfx.plop();
				if (e.t !== 'objectTapped') continue;
				sfx.tap();
				tapped.push(e.id);
			}
			tool.frame();
			orders?.frame();
			syncView(world);
			return active;
		});
		tool = createObjectTool(world, renderer);
		const order = (orders = createOrderTool(world, renderer));
		press = tool.press;
		const answers = createWish({
			think: order.thinking,
			say: (line, who, backup) => voice.say(line, who, true, backup),
			show: order.show,
			place: order.place,
			fetch: (...args) => fetch(...args)
		});
		wishes = answers;
		const stopPointer = createPointer(canvas, {
			tap(x, y) {
				const walk = () => {
					const at = renderer.pick(x, y);
					if (at) apply(world, { t: 'walkTo', at });
				};
				if (view.placing) return order.move(x, y);
				if (view.moving) return tool.place(x, y);
				const robot = view.tool === 'walk' && shown('robots') && renderer.pickRobot(x, y);
				if (robot) return (tool.select(null), order.open(robot));
				const building = view.tool === 'build' || view.tool === 'erase';
				if (!building && tool.tryTap(x, y)) return;
				if (view.tool === 'object') return tool.place(x, y);
				tool.select(null);
				if (view.tool === 'walk') return walk();
				const hit = renderer.aim(x, y);
				const erase = view.tool === 'erase';
				const cell = hit && targetCell(hit, erase);
				if (!cell) return;
				if (!inReach(world, cell)) return walk(); // too far: walk closer first
				if (!apply(world, buildCommand(cell, erase, view.color, view.material)).ok) return;
				if (!erase) diary.placed(cell);
				renderer.puff(cell);
				if (erase) sfx.pop();
				else sfx.plop();
				renderer.ghost(null);
			},
			hover(x, y) {
				if (view.moving || view.tool === 'object') return tool.hover(x, y);
				const hit = view.tool === 'walk' ? null : renderer.aim(x, y);
				const erase = view.tool === 'erase';
				const cell = hit && targetCell(hit, erase);
				renderer.ghost(cell, erase ? 0xff5050 : palette.blocks[view.color]);
			},
			drag: (dx, dy) => renderer.camera.orbit(dx, dy)
		});
		// The end-to-end tests look at the world and ask what a tap would pick.
		if (params.has('test'))
			Object.assign(window, {
				robi: {
					world,
					renderer,
					tapped,
					view,
					deselect: () => tool.select(null),
					tapObject: (id: string) => tool.tapObject(id),
					apply: (cmd: Command) => apply(world, cmd),
					say: voice.say,
					wish: answers.ask,
					save: () => saver?.flush()
				}
			});
		where = createMarks(world, renderer); // where the intro's pointing hand goes
		renderer.start();
		const typed = view.ai && !world.intro && takeWish(); // a wish from the parent area
		if (typed) void answers.ask(typed.text, typed.robot).then((line) => line && notNow(line));
		setTimeout(() => (view.thumbs = renderThumbnails()), 0); // a picture of each object for the catalogue
		return {
			renderer,
			/** Time is up: the buttons go, the robots go home, and then the pictures of today. */
			async goodnight(): Promise<string[]> {
				view.ending = true;
				closePanels();
				tool.select(null);
				apply(world, { t: 'bedtime' });
				for (let i = 0; i < 30 && world.robots.some((r) => r.queue.length); i++)
					await new Promise((r) => setTimeout(r, 500));
				return renderer.photos(diary.today(world));
			},
			stop() {
				stopPointer();
				keys.dispose();
				renderer.dispose();
			}
		};
	}
</script>

<svelte:head>
	<title>ROBI MÄNGUD</title>
</svelte:head>

<canvas bind:this={canvas}></canvas>
{#if showFps}<Fps />{/if}
{#if touchScreen}<Joystick />{/if}
<Hud {undo} stop={stopRobots} />
{#if orders}
	<RobotBar open={orders.open} think={orders.think} />
	{#if view.order}<CommandBuilder start={orders.start} />{/if}
	{#if view.ideas}<IdeaCards pick={orders.pick} />{/if}
	{#if view.placing}<PreviewControls build={orders.build} turn={orders.turn} />{/if}
{/if}
{#if wishes}<TalkButton ask={wishes.ask} />{/if}
{#if view.wish}<WishCard />{/if}
{#if view.thinking}<ThinkingBubble {where} />{/if}
<SaveIcon />
<Speech />
{#if view.menu}<BuildBar />{/if}
{#if view.catalog}<Catalog />{/if}
<ObjectRing {press} />
<Gear />
{#if orders && view.intro}<Onboarding {where} open={orders.open} buildNow={orders.buildNow} />{/if}
{#if picking}<AvatarPicker pick={picking} />{/if}
{#if photos}<SessionEnd {photos} />{/if}

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
	}
</style>
