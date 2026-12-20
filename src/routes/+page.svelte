<script lang="ts">
	import { syncView } from '#lib/game.svelte.ts';
	import { createRenderer } from '#lib/render/scene.ts';
	import { createWorld } from '#lib/sim/island.ts';
	import { step } from '#lib/sim/tick.ts';
	import { drainEvents } from '#lib/sim/world.ts';

	// A fixed seed until the world is loaded from and saved to the server (task 007).
	const SEED = 2026;

	let canvas: HTMLCanvasElement;

	$effect(() => {
		const world = createWorld(SEED);
		const renderer = createRenderer(canvas, world, (dt) => {
			step(world, dt);
			drainEvents(world); // read by the renderer and the robots once they listen (tasks 005, 010)
			syncView(world);
		});
		renderer.start();
		return () => renderer.dispose();
	});
</script>

<svelte:head>
	<title>Robotisaar</title>
</svelte:head>

<canvas bind:this={canvas}></canvas>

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
