<script lang="ts">
	import { createRenderer } from '#lib/render/scene.ts';

	let canvas: HTMLCanvasElement;

	$effect(() => {
		const renderer = createRenderer(canvas);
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
