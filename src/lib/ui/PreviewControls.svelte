<script lang="ts">
	import { WISH, closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	// Under the see-through build: build it here, turn it, or leave it.
	let { build, turn }: { build: () => void; turn: () => void } = $props();
</script>

<div class="row">
	{#if view.placing?.thing !== WISH}
		<button
			data-testid="preview-turn"
			data-say="ring.rotate"
			aria-label={et.ring.rotate}
			onclick={turn}
		>
			🔄
		</button>
	{/if}
	<button
		data-testid="preview-ok"
		class={{ go: true, red: !view.placing?.ok }}
		data-say="ui.yes"
		aria-label={et.ui.yes}
		onclick={build}
	>
		✔
	</button>
	<button data-testid="preview-cancel" data-say="ui.no" aria-label={et.ui.no} onclick={closePanels}>
		✖️
	</button>
</div>

<style>
	.row {
		position: fixed;
		top: 16px;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 12px;
	}
	button {
		width: 80px;
		height: 80px;
		border-radius: 24px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 36px;
		line-height: 1;
		touch-action: manipulation;
	}
	.go {
		width: 112px;
		height: 96px;
		background: #5fc46a;
		color: white;
		font-size: 60px;
	}
	.red {
		background: #b9b9c0;
	}
</style>
