<script lang="ts">
	// `?fps`: frames a second, counted over half a second. For checking speed, not for children.
	let fps = $state(0);

	$effect(() => {
		let frames = 0;
		let since = performance.now();
		let raf = requestAnimationFrame(function count(now) {
			frames++;
			if (now - since >= 500) {
				fps = Math.round((frames * 1000) / (now - since));
				frames = 0;
				since = now;
			}
			raf = requestAnimationFrame(count);
		});
		return () => cancelAnimationFrame(raf);
	});
</script>

<div data-testid="fps">{fps} fps</div>

<style>
	div {
		position: fixed;
		top: 8px;
		left: 8px;
		padding: 2px 8px;
		border-radius: 6px;
		background: rgb(0 0 0 / 0.6);
		color: white;
		font:
			600 14px/1.4 ui-monospace,
			monospace;
		pointer-events: none;
	}
</style>
