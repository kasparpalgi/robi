<script lang="ts">
	import { et } from '#lib/i18n/et.ts';
	import { palette } from '#lib/render/palette.ts';
	import { renderAvatars } from '#lib/render/thumbnails.ts';

	// Before the first look at the island: who am I? Eight colours, then six figures in that colour;
	// a tap on a figure is the choice. No name, no text.
	let { pick }: { pick: (look: number, color: number) => void } = $props();

	let color = $state(Math.floor(Math.random() * 8));
	let pictures = $state<string[][]>([]);
	$effect(() => {
		const timer = setTimeout(() => (pictures = renderAvatars()), 0); // after the first paint
		return () => clearTimeout(timer);
	});
	const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
	// The avatar colours, by their place in the block palette (et.colors).
	const NAMES = [0, 1, 2, 4, 5, 6, 8, 9];
</script>

<div class="picker" data-testid="avatar-picker">
	<div class="colors">
		{#each palette.avatar as c, i (i)}
			<button
				data-testid="avatar-color-{i}"
				class={{ sel: color === i }}
				style:background={css(c)}
				aria-label={et.colors[NAMES[i]]}
				data-say="colors.{NAMES[i]}"
				onclick={() => (color = i)}
			></button>
		{/each}
	</div>
	<div class="looks">
		{#each [0, 1, 2, 3, 4, 5] as look (look)}
			<button
				data-testid="avatar-look-{look}"
				aria-label={String(look + 1)}
				onclick={() => pick(look, color)}
			>
				{#if pictures[color]}
					<img src={pictures[color][look]} alt="" width="150" height="150" />
				{:else}
					<span style:color={css(palette.avatar[color])}>●</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.picker {
		position: fixed;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 32px;
		background: linear-gradient(#6fb2ea, #d8eefc 70%, #8fd18b);
		z-index: 10;
	}
	.colors,
	.looks {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 14px;
	}
	.colors button {
		width: 72px;
		height: 72px;
		border-radius: 50%;
		border: 4px solid rgb(255 255 255 / 0.9);
		transition: transform 0.15s;
	}
	.colors .sel {
		transform: scale(1.2);
		border-color: #3b3b4f;
	}
	.looks {
		max-width: 560px;
	}
	.looks button {
		width: 160px;
		height: 160px;
		padding: 0;
		border-radius: 32px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.55);
		font-size: 80px;
		touch-action: manipulation;
	}
	.looks button:active {
		transform: scale(0.95);
	}
</style>
