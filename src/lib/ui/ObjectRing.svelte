<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { RingButton } from '#lib/input/objectTool.ts';

	let { press }: { press: (button: RingButton) => void } = $props();

	const buttons: { id: RingButton; icon: string }[] = [
		{ id: 'move', icon: '🧲' },
		{ id: 'rotate', icon: '🔄' },
		{ id: 'copy', icon: '➕' },
		{ id: 'color', icon: '🎨' },
		{ id: 'size', icon: '📏' },
		{ id: 'remove', icon: '🗑️' }
	];
	const R = 118; // pixels from the object to the middle of each button
	const HALF = 36;
	// The six buttons round a circle, the first at the top.
	const spots = buttons.map((_, i) => {
		const a = ((-90 + i * 60) * Math.PI) / 180;
		return [Math.cos(a) * R - HALF, Math.sin(a) * R - HALF];
	});
	let width = $state(1000);
	let height = $state(700);

	// The ring stays on the screen even when the object is at its edge.
	const x = $derived(Math.min(Math.max(view.ring?.x ?? 0, R + HALF + 8), width - R - HALF - 8));
	const y = $derived(Math.min(Math.max(view.ring?.y ?? 0, R + HALF + 8), height - R - HALF - 8));
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} />

{#if view.ring}
	{#key view.shake}
		<div class="ring" style:left="{x}px" style:top="{y}px">
			{#each buttons as b, i (b.id)}
				<button
					data-testid="ring-{b.id}"
					class={{ on: b.id === 'move' && view.moving, shake: view.shake > 0 }}
					style:left="{spots[i][0]}px"
					style:top="{spots[i][1]}px"
					aria-label={et.ring[b.id]}
					data-say="ring.{b.id}"
					title={et.ring[b.id]}
					disabled={b.id === 'size' && !view.resizable}
					onclick={() => press(b.id)}
				>
					{b.icon}
				</button>
			{/each}
		</div>
	{/key}
{/if}

<style>
	.ring {
		position: fixed;
		width: 0;
		height: 0;
		z-index: 1;
	}
	button {
		position: absolute;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.75);
		font-size: 34px;
		line-height: 1;
		touch-action: manipulation;
	}
	button:disabled {
		opacity: 0.35;
	}
	button:active:not(:disabled),
	.on {
		background: rgb(255 184 112 / 0.95);
	}
	.shake {
		animation: shake 0.3s;
	}
	@keyframes shake {
		25% {
			translate: -6px 0;
		}
		75% {
			translate: 6px 0;
		}
	}
</style>
