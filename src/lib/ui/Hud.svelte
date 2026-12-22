<script lang="ts">
	import { closePanels, shown, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	let { undo, stop }: { undo: () => void; stop: () => void } = $props();

	// A finger always turns the camera by dragging. A mouse does it only while 👀 is on.
	let mouse = $state(false);
	$effect(() => void (mouse = matchMedia('(any-hover: hover)').matches));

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
		const open = !view.menu;
		closePanels();
		view.menu = open;
		if (open) view.tool = 'build';
	}
	function toggleCatalog() {
		const open = !view.catalog;
		closePanels();
		view.catalog = open;
	}
</script>

<div class="hud">
	{#if shown('catalog')}
		<button
			data-testid="catalog-button"
			class={{ on: view.catalog || view.tool === 'object' }}
			aria-label={et.ui.catalog}
			data-say="ui.catalog"
			title={et.ui.catalog}
			onclick={toggleCatalog}
		>
			{#if view.tool === 'object' && view.defId && view.thumbs[view.defId]}
				<img src={view.thumbs[view.defId]} alt="" width="64" height="64" />
			{:else}
				🎠
			{/if}
		</button>
	{/if}
	{#if shown('build')}
		<button
			data-testid="build-button"
			class={{ on: view.menu }}
			aria-label={et.ui.build}
			data-say="ui.build"
			title={et.ui.build}
			onclick={toggleBuild}
		>
			🧱
		</button>
	{/if}
	{#if view.tool === 'object'}
		<button
			data-testid="stop-placing"
			aria-label={et.ui.stopPlacing}
			data-say="ui.stopPlacing"
			title={et.ui.stopPlacing}
			onclick={closePanels}
		>
			✔️
		</button>
	{/if}
	{#if mouse && shown('look')}
		<button
			data-testid="look-button"
			class={{ on: view.look }}
			aria-label={et.ui.look}
			data-say="ui.look"
			title={et.ui.look}
			onclick={() => (view.look = !view.look)}
		>
			👀
		</button>
	{/if}
	{#if shown('undo')}
		<button
			data-testid="undo-button"
			aria-label={et.ui.undo}
			data-say="ui.undo"
			title={et.ui.undo}
			onpointerdown={press}
			onpointerup={release}
			onpointerleave={release}
			onpointercancel={release}
		>
			↶
		</button>
	{/if}
	{#if shown('stop')}
		<button
			data-testid="stop-button"
			aria-label={et.ui.stop}
			data-say="ui.stop"
			title={et.ui.stop}
			onclick={stop}
		>
			✋
		</button>
	{/if}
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
