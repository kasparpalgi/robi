<script lang="ts">
	import { et } from '#lib/i18n/et.ts';
	import { palette } from '#lib/render/palette.ts';
	import type { Who } from '#lib/session.ts';
	import Face from './Face.svelte';
	import { AVATAR_COLORS } from './pictures.ts';

	// Who plays today? The faces of the children (shared/profile.ts), and a tap on one starts the game. The only text is
	// the name that the parent has given at /vanem: its letters hop one after another.
	// One whose time is up for today sleeps.
	let { children, choose }: Who = $props();
	const paint = (color: number) => `#${palette.avatar[color].toString(16).padStart(6, '0')}`;
</script>

<div class="who" data-testid="who-plays">
	{#each children as { id, look, color, name, left } (id)}
		<button
			data-testid="who-{id}"
			class={{ asleep: left <= 0 }}
			style:--paint={paint(color)}
			aria-label={name || et.colors[AVATAR_COLORS[color]]}
			data-say="colors.{AVATAR_COLORS[color]}"
			onclick={() => choose(id)}
		>
			<Face {look} {color} size={200} />
			{#if left <= 0}<span class="moon">🌙</span>{/if}
			{#if name}
				<span class="name">
					{#each name as letter, i (i)}<b style:animation-delay="{i * 0.12}s">{letter}</b>{/each}
				</span>
			{/if}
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
		gap: 88px 32px;
		background: linear-gradient(#6fb2ea, #d8eefc 70%, #8fd18b);
		z-index: 10;
	}
	button {
		position: relative;
		width: 232px;
		height: 232px;
		padding: 0;
		border: 10px solid var(--paint);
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
	.moon {
		position: absolute;
		right: 8px;
		top: 0;
		font-size: 64px;
	}
	.name {
		position: absolute;
		left: 50%;
		top: calc(100% + 12px);
		translate: -50%;
		font-size: 52px;
		line-height: 1.1;
		white-space: pre;
		text-transform: uppercase;
	}
	b {
		display: inline-block;
		margin: 0 2px;
		font-weight: 900;
		color: var(--paint);
		-webkit-text-stroke: 10px #3b3b4f;
		paint-order: stroke fill;
		stroke-linejoin: round;
		animation: hop 2.4s ease-in-out infinite;
	}
	.asleep b {
		animation: none;
	}
	@keyframes hop {
		0%,
		24%,
		100% {
			transform: none;
		}
		12% {
			transform: translateY(-16px) rotate(-6deg);
		}
	}
</style>
