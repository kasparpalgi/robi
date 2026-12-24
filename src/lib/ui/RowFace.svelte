<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import type { Card } from '#lib/sim/robots/row.ts';
	import { JOB_ICONS, WHEN_ICONS, pictureOf } from './pictures.ts';

	// The picture on a card of a row: the thing with its job in the corner, or only the job. Above it, when it is done only if …
	let { card }: { card: Card } = $props();
	const { picture = '', icon } = $derived(card.thing ? pictureOf(card.job, card.thing) : {});
</script>

{#if card.when}<i class="when">{WHEN_ICONS[card.when]}❓</i>{/if}
{#if view.thumbs[picture]}
	<img src={view.thumbs[picture]} alt="" />
{:else}
	<span>{icon ?? JOB_ICONS[card.job]}</span>
{/if}
{#if card.thing}<i class="job">{JOB_ICONS[card.job]}</i>{/if}

<style>
	img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	span {
		font-size: 36px;
	}
	i {
		position: absolute;
		font-style: normal;
		font-size: 20px;
		line-height: 1;
	}
	.job {
		right: 2px;
		bottom: 2px;
	}
	.when {
		left: 50%;
		top: -12px;
		translate: -50%;
		padding: 2px 4px;
		border-radius: 10px;
		background: #ffe066;
		white-space: nowrap;
	}
</style>
