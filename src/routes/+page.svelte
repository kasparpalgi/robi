<script lang="ts">
	import { sfx } from '#lib/audio/sfx.ts';
	import { voice } from '#lib/audio/voice.ts';
	import { buildCommand, inReach, targetCell } from '#lib/input/build.ts';
	import { syncView, view } from '#lib/game.svelte.ts';
	import { getPlay, startClock } from '#lib/play-clock.ts';
	import { openWorld, type Saver } from '#lib/save-client.ts';
	import { createKeys } from '#lib/input/keys.ts';
	import { createObjectTool, type RingButton } from '#lib/input/objectTool.ts';
	import { createOrderTool } from '#lib/input/orderTool.ts';
	import { createPointer } from '#lib/input/pointer.ts';
	import { steerCommand } from '#lib/input/steer.ts';
	import { isTouchDevice, touch } from '#lib/input/touch.ts';
	import { palette } from '#lib/render/palette.ts';
	import { createRenderer } from '#lib/render/scene.ts';
	import { renderThumbnails } from '#lib/render/thumbnails.ts';
	import { apply, type Command } from '#lib/sim/commands.ts';
	import { createWorld } from '#lib/sim/island.ts';
	import { wake } from '#lib/sim/life.ts';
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
	import TimeUp from '#lib/ui/TimeUp.svelte';

	// The end-to-end tests use a fixed world that is never saved, unless the address names a `world`.
	// Nothing moves there by itself unless it says `life`.
	const TEST_SEED = 2026;

	let canvas: HTMLCanvasElement;
	let touchScreen = $state(false);
	let showFps = $state(false);
	let undo = $state(() => {});
	let stopRobots = $state(() => {});
	let orders = $state.raw<ReturnType<typeof createOrderTool> | null>(null);
	let press = $state((_: RingButton) => {});
	let timeUp = $state(false);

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
			const ended = async (saver?: Saver) => {
				await saver?.flush();
				stop();
				stop = () => {};
				timeUp = true;
			};
			if (play && play.left <= 0) {
				timeUp = true;
				return;
			}
			if (fixed) {
				const world = createWorld(TEST_SEED);
				if (params.has('life')) wake(world);
				stop = start(world, params);
				return;
			}
			const { world, saver } = await openWorld(
				name ?? play?.world ?? 'main',
				(b) => (view.saving = b)
			);
			if (gone) return saver.stop();
			if (!params.has('test') || params.has('life')) wake(world, play?.calm);
			const stopGame = start(world, params, saver);
			const stopClock = play
				? startClock(play.left, () => ended(saver), Number(params.get('clock')) || 1)
				: () => {};
			stop = () => (stopGame(), stopClock(), saver.stop());
		})();
		return () => {
			gone = true;
			stop();
		};
	});

	function start(world: World, params: URLSearchParams, saver?: Saver) {
		const keys = createKeys();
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
			for (const e of events) {
				if (e.t === 'robotSays') voice.say(e.line);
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
		const stopPointer = createPointer(canvas, {
			tap(x, y) {
				const walk = () => {
					const at = renderer.pick(x, y);
					if (at) apply(world, { t: 'walkTo', at });
				};
				if (view.placing) return order.move(x, y);
				if (view.moving) return tool.place(x, y);
				const robot = view.tool === 'walk' && renderer.pickRobot(x, y);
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
					save: () => saver?.flush()
				}
			});
		renderer.start();
		setTimeout(() => (view.thumbs = renderThumbnails()), 0); // a picture of each object for the catalogue
		return () => {
			stopPointer();
			keys.dispose();
			renderer.dispose();
		};
	}
</script>

<svelte:head>
	<title>Robotisaar</title>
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
<SaveIcon />
<Speech />
{#if view.menu}<BuildBar />{/if}
{#if view.catalog}<Catalog />{/if}
<ObjectRing {press} />
<Gear />
{#if timeUp}<TimeUp />{/if}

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
