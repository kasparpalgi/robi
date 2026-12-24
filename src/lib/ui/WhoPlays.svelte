<script lang="ts">
	import { et } from '#lib/i18n/et.ts';
	import { palette } from '#lib/render/palette.ts';
	import type { Who } from '#lib/session.ts';
	import Face from './Face.svelte';
	import { AVATAR_COLORS } from './pictures.ts';

	// Who plays today? The faces of the children (shared/profile.ts), and a tap on one starts the game. No text.
	// One whose time is up for today sleeps.
	let { children, choose }: Who = $props();
</script>

<div class="who" data-testid="who-plays">
	{#each children as { id, look, color, left } (id)}
		<button
			data-testid="who-{id}"
			class={{ asleep: left <= 0 }}
			style:border-color="#{palette.avatar[color].toString(16).padStart(6, '0')}"
			aria-label={et.colors[AVATAR_COLORS[color]]}
			data-say="colors.{AVATAR_COLORS[color]}"
			onclick={() => choose(id)}
		>
			<Face {look} {color} size={200} />
			{#if left <= 0}<span>🌙</span>{/if}
		</button>
	{/each}
</div>

<style>
	.who {
		position: fixed;
		inset: 0;
		display: flex;
		flex-wrap: wrap;
		place-content: center;
		gap: 32px;
		background: linear-gradient(#6fb2ea, #d8eefc 70%, #8fd18b);
		z-index: 10;
	}
	button {
		position: relative;
		width: 232px;
		height: 232px;
		padding: 0;
		border: 10px solid;
		border-radius: 40px;
		background: rgb(255 255 255 / 0.7);
		touch-action: manipulation;
	}
	button:active {
		transform: scale(0.95);
	}
	.asleep :global(img) {
		opacity: 0.4;
	}
	span {
		position: absolute;
		right: 8px;
		top: 0;
		font-size: 64px;
	}
</style>
