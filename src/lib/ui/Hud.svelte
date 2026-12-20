<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	let { undo }: { undo: () => void } = $props();

	let timer: ReturnType<typeof setInterval> | undefined;
	// A press undoes one step; holding it rewinds one step a second.
	function press() {
		undo();
		timer = setInterval(undo, 1000);
	}
	function release() {
		clearInterval(timer);
	}
	function toggleBuild() {
		view.menu = !view.menu;
		view.tool = view.menu ? 'build' : 'walk';
	}
</script>

<div class="hud">
	<button
		data-testid="build-button"
		class={{ on: view.menu }}
		aria-label={et.build}
		title={et.build}
		onclick={toggleBuild}
	>
		🧱
	</button>
	<button
		data-testid="undo-button"
		aria-label={et.undo}
		title={et.undo}
		onpointerdown={press}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
	>
		↶
	</button>
</div>

<style>
	.hud {
		position: fixed;
		top: 16px;
		right: max(16px, env(safe-area-inset-right));
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	button {
		width: 80px;
		height: 80px;
		border-radius: 24px;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.5);
		font-size: 40px;
		line-height: 1;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	button:active,
	button.on {
		background: rgb(255 184 112 / 0.9);
	}
</style>
