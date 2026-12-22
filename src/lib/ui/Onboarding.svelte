<script lang="ts">
	import { untrack } from 'svelte';
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { RobotId } from '#lib/shared/save.ts';
	import Hand from './Hand.svelte';
	import PictureCard from './PictureCard.svelte';

	// The first five minutes on screen (sim/onboarding.ts has the steps): the picture cards, and a
	// pulsing ring with a pointing hand on what to tap next. No text.
	let {
		where,
		open,
		buildNow
	}: {
		where: (mark: string) => [number, number] | null; // a mark in the world, on the screen (render/marks.ts)
		open: (robot: RobotId) => void;
		buildNow: (blueprint: string) => void;
	} = $props();

	// Each step starts from the world with nothing open, and some open what they are about.
	$effect(() => {
		const step = view.intro?.step;
		if (!step) return;
		untrack(() => {
			closePanels();
			if (step === 'color') {
				view.menu = true; // the colour wheel
				view.tool = 'build';
			}
			if (step === 'order') open('kopp');
		});
	});
</script>

<Hand marks={view.intro?.marks ?? []} {where} />

{#if view.intro?.cards.length}
	<div class="cards">
		{#each view.intro.cards as id (id)}
			<PictureCard
				id="intro-card-{id}"
				say="things.{id}"
				label={et.things[id as keyof typeof et.things]}
				picture="build.{id}"
				icon="🏠"
				onclick={() => buildNow(id)}
			/>
		{/each}
	</div>
{/if}

<style>
	.cards {
		position: fixed;
		left: 50%;
		top: 18%;
		transform: translateX(-50%);
		display: flex;
		gap: 24px;
		z-index: 2;
		animation: rise 0.6s ease-out;
	}
	@keyframes rise {
		from {
			translate: 0 60px;
			opacity: 0;
		}
	}
</style>
