<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import HatButton from './HatButton.svelte';

	// The end of the adventure: the friends who live on the island now, and the hats that have opened. A tap puts one on.
	let { wear }: { wear: (hat: number) => void } = $props();
	const prize = $derived(view.prize!);
</script>

<div class="shade">
	<div class="card" data-testid="quest-prize">
		<div class="row friends">
			{#each prize.friends as kind, i (kind)}
				<img src={view.thumbs[`friend.${kind}`]} alt="" style:animation-delay="{i * 0.12}s" />
			{/each}
		</div>
		{#if prize.hats.length}
			<div class="row" data-testid="prize-hats">
				<span class="new">✨</span>
				{#each prize.hats as hat (hat)}<HatButton {hat} {wear} />{/each}
				<span class="new">✨</span>
			</div>
		{/if}
		<button
			data-testid="prize-ok"
			data-say="ui.close"
			aria-label={et.ui.close}
			onclick={closePanels}
		>
			✔️
		</button>
	</div>
</div>

<style>
	.shade {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(59 59 79 / 0.35);
		z-index: 4;
	}
	.card {
		max-width: 92vw;
		max-height: 94vh;
		overflow-y: auto;
		box-sizing: border-box;
		padding: 36px 28px 20px; /* they jump */
		border-radius: 32px;
		background: linear-gradient(#bfe3fa, #eaf6ff);
		display: grid;
		justify-items: center;
		gap: 16px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 12px;
	}
	.friends img {
		width: min(130px, 15vw, 24vh);
		animation: hop 0.45s ease-out infinite alternate;
	}
	@keyframes hop {
		to {
			translate: 0 -18px;
		}
	}
	.new {
		font-size: 48px;
	}
	button {
		width: 120px;
		height: 88px;
		border-radius: 26px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: #bdf0bd;
		font-size: 44px;
		touch-action: manipulation;
	}
</style>
