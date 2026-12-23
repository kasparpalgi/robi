<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { Idea } from '#lib/sim/robots/ideas.ts';
	import PictureCard from './PictureCard.svelte';
	import { pictureOf } from './pictures.ts';

	// 💡: three things the island could use now.
	let { pick }: { pick: (idea: Idea) => void } = $props();

	const picture = ({ task }: Idea) =>
		'place' in task ? { picture: task.place } : pictureOf(task.job, task.thing);
</script>

<div class="cards" data-testid="ideas">
	{#each view.ideas ?? [] as idea (idea.id)}
		<PictureCard
			id="idea-{idea.id}"
			say="ideas.{idea.id}"
			label={et.ideas[idea.id]}
			{...picture(idea)}
			onclick={() => pick(idea)}
		/>
	{/each}
	<button
		data-testid="ideas-close"
		data-say="ui.close"
		aria-label={et.ui.close}
		onclick={closePanels}
	>
		✖️
	</button>
</div>

<style>
	.cards {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		width: min(var(--wide, 560px), calc(100vw - 130px));
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.8);
		display: grid;
		grid-template-columns: repeat(3, 1fr) 76px;
		gap: 8px;
		z-index: 1;
	}
	button {
		height: 76px;
		padding: 0;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 30px;
		line-height: 1;
		touch-action: manipulation;
	}
</style>
