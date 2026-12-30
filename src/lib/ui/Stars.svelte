<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	// How hard this player has it against a friend, or both who play at this computer. Each one chooses their own, so a grown-up can take ⭐⭐⭐.
</script>

<div class="stars">
	{#each et.stars as name, i (i)}
		<button
			class={{ on: view.stars === i }}
			data-testid="stars-{i + 1}"
			data-say="stars.{i}"
			aria-label={name}
			title={name}
			onclick={() => (view.stars = i)}
		>
			{'⭐'.repeat(i + 1)}
		</button>
	{/each}
</div>

<style>
	.stars {
		display: flex;
		gap: 10px;
	}
	button {
		height: 64px;
		padding: 0 14px;
		border-radius: 20px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 24px;
		touch-action: manipulation;
	}
	.on {
		border-color: #ffb870;
	}
</style>
