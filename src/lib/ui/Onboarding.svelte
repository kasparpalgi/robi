<script lang="ts">
	import { untrack } from 'svelte';
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { RobotId } from '#lib/shared/save.ts';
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

	const WORLD = /^(ahead|target|robot:|object:)/;
	let spot = $state<{ x: number; y: number; r: number; button: boolean } | null>(null);

	/** The first mark that is on screen: a button that is not pressed yet, or a point in the world. */
	function locate(marks: string[]) {
		for (const mark of marks) {
			if (!WORLD.test(mark)) {
				const el = document.querySelector(`[data-testid="${mark}"]`);
				if (!el || el.classList.contains('on')) continue;
				const box = el.getBoundingClientRect();
				return {
					x: box.x + box.width / 2,
					y: box.y + box.height / 2,
					r: box.width / 2 + 10,
					button: true
				};
			}
			const at = where(mark);
			if (at) return { x: at[0], y: at[1], r: 44, button: false };
		}
		return null;
	}

	$effect(() => {
		const marks = view.intro?.marks ?? [];
		let frame = 0;
		const follow = () => {
			spot = locate(marks);
			frame = requestAnimationFrame(follow);
		};
		if (marks.length) follow();
		else spot = null;
		return () => cancelAnimationFrame(frame);
	});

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

{#if spot}
	<div
		class="ring"
		data-testid="intro-hand"
		style:left="{spot.x}px"
		style:top="{spot.y}px"
		style:width="{spot.r * 2}px"
		style:height="{spot.r * 2}px"
	>
		<span class={{ hand: true, up: spot.button }}>{spot.button ? '👆' : '👇'}</span>
	</div>
{/if}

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
	.ring {
		position: fixed;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		border: 6px solid #ffe066;
		box-shadow: 0 0 18px #ffe066;
		pointer-events: none;
		z-index: 3;
		animation: pulse 1s ease-in-out infinite alternate;
	}
	.hand {
		position: absolute;
		left: 50%;
		bottom: 100%;
		transform: translateX(-50%);
		font-size: 56px;
		animation: point 0.6s ease-in-out infinite alternate;
	}
	.hand.up {
		top: 100%;
		bottom: auto;
	}
	@keyframes pulse {
		to {
			transform: translate(-50%, -50%) scale(1.25);
			opacity: 0.7;
		}
	}
	@keyframes point {
		to {
			translate: 0 12px;
		}
	}
	.hand.up {
		animation-direction: alternate-reverse;
	}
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
