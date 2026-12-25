<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { palette } from '#lib/render/palette.ts';
	import Face from './Face.svelte';
	import { MATERIAL_ICONS } from './pictures.ts';

	// The other one wants to remove what this player has built today: ✔ or ✖. The one who asked sees that it waits.
	let { answer }: { answer: (yes: boolean) => void } = $props();

	const ask = $derived(
		view.race || view.find || view.match || view.tag || view.ending ? null : view.ask
	);
	const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

	$effect(() => {
		if (ask && !ask.mine) voice.say('ui.mayI');
	});
</script>

{#snippet thing()}
	{#if ask?.block}
		<span class="block" style:background={css(palette.blocks[(ask.block - 1) % 12])}>
			{MATERIAL_ICONS[Math.floor((ask.block - 1) / 12)]}
		</span>
	{:else if ask?.letter}
		<span class="block">{ask.letter}</span>
	{:else if ask?.def}
		<img src={view.thumbs[ask.def]} alt="" width="110" height="110" />
	{/if}
{/snippet}

{#if ask?.mine}
	<div class="card waiting" data-testid="ask-waiting">
		{@render thing()}
		<span class="turning">⏳</span>
		<Face look={ask.look} color={ask.color} size={80} />
	</div>
{:else if ask}
	<div class="shade">
		<div class="card" data-testid="ask-card">
			<div class="row">
				<Face look={ask.look} color={ask.color} />
				{@render thing()}
				<span>🗑️</span>
			</div>
			<div class="row">
				<button
					class="yes"
					data-testid="ask-yes"
					data-say="ui.yes"
					aria-label={et.ui.yes}
					onclick={() => answer(true)}
				>
					✔️
				</button>
				<button
					data-testid="ask-no"
					data-say="ui.no"
					aria-label={et.ui.no}
					onclick={() => answer(false)}
				>
					✖️
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.shade {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(59 59 79 / 0.35);
		z-index: 6;
	}
	.card {
		padding: 20px;
		border-radius: 32px;
		background: rgb(255 255 255 / 0.95);
		display: grid;
		justify-items: center;
		gap: 16px;
		font-size: 64px;
	}
	.waiting {
		position: fixed;
		top: 16px;
		left: 50%;
		translate: -50%;
		display: flex;
		align-items: center;
		z-index: 6;
		pointer-events: none;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.block {
		width: 100px;
		height: 100px;
		border-radius: 20px;
		display: grid;
		place-items: center;
		background: #eee;
		font-size: 56px;
	}
	.turning {
		animation: turn 2s ease-in-out infinite;
	}
	@keyframes turn {
		to {
			rotate: 180deg;
		}
	}
	button {
		width: 110px;
		height: 100px;
		border-radius: 28px;
		border: 4px solid #e8e8ef;
		background: #fff;
		font-size: 48px;
		touch-action: manipulation;
	}
	.yes {
		background: #bdf0bd;
	}
</style>
