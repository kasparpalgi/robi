<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { HATS, opened } from '#lib/sim/quest/hats.ts';

	// A hat on the child's own avatar. One that is still shut is grey, with the stars it needs.
	let { hat, wear }: { hat: number; wear: (hat: number) => void } = $props();
	const open = $derived(opened(hat, view.album.stars));
</script>

<button
	class={{ on: view.album.hat === hat, shut: !open }}
	data-testid="hat-{hat}"
	data-open={open}
	aria-label={et.hats[hat]}
	title={et.hats[hat]}
	onclick={() => wear(hat)}
>
	<img src={view.thumbs[`hat.${hat}`]} alt="" />
	{#if !open}<span>⭐ {HATS[hat].stars}</span>{/if}
</button>

<style>
	button {
		position: relative;
		width: min(124px, 28vh); /* two rows on a phone */
		aspect-ratio: 1;
		padding: 0;
		border-radius: 24px;
		border: 5px solid rgb(255 255 255 / 0.9);
		background: linear-gradient(#bfe3fa, #eaf6ff);
		touch-action: manipulation;
	}
	img {
		width: 100%;
	}
	.shut img {
		filter: grayscale(1) brightness(0.6);
		opacity: 0.45;
	}
	span {
		position: absolute;
		inset: auto 0 6px;
		color: #3b3b4f;
		font:
			700 20px system-ui,
			sans-serif;
	}
	.on {
		border-color: #ffb870;
	}
	button:active {
		transform: scale(0.95);
	}
</style>
