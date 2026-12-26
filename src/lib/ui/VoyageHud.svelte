<script lang="ts">
	import { fade } from 'svelte/transition';
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createVoyageTool } from '#lib/input/voyageTool.ts';
	import { PLACES } from '#lib/sim/voyage/isle.ts';

	// The second island on screen (sim/voyage/): what its three secret places hide, grey until it is found, its stars, 🛷, and ⛵🏠
	// for the one who began. No text and no time. A mist hides that one island goes and another comes. Hud.svelte has the buttons to
	// build with, and the strip makes room for their panels.
	let { tool }: { tool: ReturnType<typeof createVoyageTool> } = $props();

	const voyage = $derived(view.voyage!);
	const PICTURE = { fall: 'snowman', tree: 'friend.owl' } as const;
</script>

{#if voyage.step !== 'here'}
	<div class={['mist', voyage.step]} out:fade|global={{ duration: 700 }}></div>
{/if}

<div
	class={{ strip: true, hidden: view.menu || view.catalog }}
	data-testid="voyage"
	data-step={voyage.step}
>
	{#each PLACES as place (place)}
		{const found = $derived(voyage.found.includes(place))}
		<span class={{ secret: true, found }} data-testid="secret-{place}" data-found={found}>
			{#if place === 'bridge'}
				<b>⭐</b>
			{:else}
				<img src={view.thumbs[PICTURE[place]]} alt="" />
			{/if}
		</span>
	{/each}
	<span class="stars" data-testid="voyage-stars" data-got={voyage.stars.filter(Boolean).length}>
		{#each voyage.stars as got, i (i)}<i class={{ got }}>⭐</i>{/each}
	</span>
</div>

{#if voyage.step === 'here'}
	<button
		class="sled"
		data-testid="voyage-sled"
		data-say="ui.sled"
		aria-label={et.ui.sled}
		title={et.ui.sled}
		onclick={tool.sled}
	>
		🛷
	</button>
{/if}
{#if voyage.mine && voyage.step === 'here'}
	<button
		class={{ leave: true, calls: voyage.found.length === PLACES.length }}
		data-testid="voyage-leave"
		data-say="ui.sailHome"
		aria-label={et.ui.sailHome}
		title={et.ui.sailHome}
		onclick={tool.leave}
	>
		⛵🏠
	</button>
{/if}

<style>
	.mist {
		position: fixed;
		inset: 0;
		background: #f4fafe;
		pointer-events: none;
		z-index: 2;
	}
	.out {
		animation: clear 1.4s ease-in both;
	}
	.back {
		animation: clear 1.1s 2.4s ease-in reverse both;
	}
	@keyframes clear {
		to {
			opacity: 0;
		}
	}
	.strip {
		position: fixed;
		top: 16px;
		left: 50%;
		translate: -50%;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 14px;
		border-radius: 24px;
		background: rgb(255 255 255 / 0.85);
		pointer-events: none;
	}
	.hidden {
		visibility: hidden;
	}
	.secret {
		width: 64px;
		height: 64px;
		display: grid;
		place-items: center;
		border-radius: 18px;
		filter: brightness(0);
		opacity: 0.25;
	}
	.secret img {
		width: 100%;
	}
	.secret b {
		font-size: 44px;
		line-height: 1;
	}
	.found {
		filter: none;
		opacity: 1;
		background: rgb(155 225 93 / 0.7);
		animation: hop 0.35s ease-out 6 alternate;
	}
	@keyframes hop {
		to {
			translate: 0 -12px;
		}
	}
	.stars {
		display: flex;
		font-size: 22px;
	}
	i {
		font-style: normal;
		filter: grayscale(1);
		opacity: 0.45;
	}
	.got {
		filter: none;
		opacity: 1;
	}
	button {
		position: fixed;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.85);
		line-height: 1;
		touch-action: manipulation;
	}
	.leave {
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		width: 124px;
		height: 84px;
		border-radius: 24px;
		font-size: 40px;
	}
	/* Where 💦 is in the adventure (QuestHud.svelte). */
	.sled {
		right: max(256px, calc(env(safe-area-inset-right) + 256px));
		bottom: max(28px, env(safe-area-inset-bottom));
		width: 112px;
		height: 112px;
		border-radius: 50%;
		font-size: 60px;
		z-index: 3; /* over what a robot says */
	}
	.calls {
		animation: call 0.7s ease-in-out infinite alternate;
	}
	@keyframes call {
		to {
			box-shadow: 0 0 0 14px rgb(255 209 102 / 0.7);
		}
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	/* A phone on its side. */
	@media (max-height: 500px) {
		.strip {
			top: 8px;
		}
		.secret {
			width: 40px;
			height: 40px;
		}
		.secret b {
			font-size: 28px;
		}
		.stars {
			font-size: 15px;
		}
		.leave {
			width: 92px;
			height: 64px;
			font-size: 28px;
		}
		.sled {
			right: max(124px, calc(env(safe-area-inset-right) + 124px)); /* beside what Piilu says */
			width: 92px;
			height: 92px;
			font-size: 48px;
		}
	}
</style>
