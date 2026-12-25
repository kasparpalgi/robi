<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { HATS } from '#lib/sim/quest/hats.ts';
	import HatButton from './HatButton.svelte';

	// 🎩: every hat on the child's own avatar, and how many stars the island has.
	let { wear }: { wear: (hat: number) => void } = $props();
</script>

<div class="card" data-testid="hats">
	<span class="stars" data-testid="album-stars">⭐ {view.album.stars}</span>
	{#each HATS.keys() as hat (hat)}<HatButton {hat} {wear} />{/each}
	<button
		class="close"
		data-testid="hats-close"
		data-say="ui.close"
		aria-label={et.ui.close}
		onclick={closePanels}
	>
		✖️
	</button>
</div>

<style>
	.card {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		max-width: min(720px, calc(100vw - 130px));
		max-height: calc(100vh - 124px);
		overflow-y: auto;
		box-sizing: border-box;
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.85);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		z-index: 1;
	}
	.stars {
		width: min(124px, 28vh);
		text-align: center;
		color: #3b3b4f;
		font:
			800 32px system-ui,
			sans-serif;
	}
	.close {
		width: 72px;
		height: 72px;
		border-radius: 20px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 30px;
		touch-action: manipulation;
	}
</style>
