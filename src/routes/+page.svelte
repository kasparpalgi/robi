<script lang="ts">
	import { sfx } from '#lib/audio/sfx.ts';
	import { buildCommand, inReach, targetCell } from '#lib/input/build.ts';
	import { syncView, view } from '#lib/game.svelte.ts';
	import { createKeys } from '#lib/input/keys.ts';
	import { createPointer } from '#lib/input/pointer.ts';
	import { steerCommand } from '#lib/input/steer.ts';
	import { isTouchDevice, touch } from '#lib/input/touch.ts';
	import { palette } from '#lib/render/palette.ts';
	import { createRenderer } from '#lib/render/scene.ts';
	import { apply, type Command } from '#lib/sim/commands.ts';
	import { createWorld } from '#lib/sim/island.ts';
	import { step } from '#lib/sim/tick.ts';
	import { drainEvents } from '#lib/sim/world.ts';
	import BuildBar from '#lib/ui/BuildBar.svelte';
	import Hud from '#lib/ui/Hud.svelte';
	import Fps from '#lib/ui/Fps.svelte';
	import Joystick from '#lib/ui/Joystick.svelte';

	// A fixed seed until the world is loaded from and saved to the server (task 007).
	const SEED = 2026;

	let canvas: HTMLCanvasElement;
	let touchScreen = $state(false);
	let showFps = $state(false);
	let undo = $state(() => {});

	$effect(() => {
		touchScreen = isTouchDevice();
		const params = new URLSearchParams(location.search);
		showFps = params.has('fps');

		const world = createWorld(SEED);
		const keys = createKeys();
		undo = () => {
			if (apply(world, { t: 'undo' }).ok) sfx.rewind();
		};
		let steering = false;
		const renderer = createRenderer(canvas, world, (dt) => {
			// Held keys and the stick, once a frame; a quiet frame after they let go stops the avatar.
			const cmd = steerCommand(keys.read(), touch, renderer.camera.forward());
			const active = cmd.x !== 0 || cmd.z !== 0 || cmd.jump;
			if (active || steering) apply(world, cmd);
			steering = active;
			step(world, dt);
			renderer.changed(drainEvents(world)); // the robots read them too, once they exist (task 010)
			syncView(world);
			return active;
		});
		const stopPointer = createPointer(canvas, {
			tap(x, y) {
				const walk = () => {
					const at = renderer.pick(x, y);
					if (at) apply(world, { t: 'walkTo', at });
				};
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
				robi: { world, renderer, apply: (cmd: Command) => apply(world, cmd) }
			});
		renderer.start();
		return () => {
			stopPointer();
			keys.dispose();
			renderer.dispose();
		};
	});
</script>

<svelte:head>
	<title>Robotisaar</title>
</svelte:head>

<canvas bind:this={canvas}></canvas>
{#if showFps}<Fps />{/if}
{#if touchScreen}<Joystick />{/if}
<Hud {undo} />
{#if view.menu}<BuildBar />{/if}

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
