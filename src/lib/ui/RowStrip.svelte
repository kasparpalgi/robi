<script lang="ts">
	import { nothingOpen, view } from '#lib/game.svelte.ts';
	import RowFace from './RowFace.svelte';

	// The row a robot is doing right now: the card it is at lights up. ✋ stops it.
	const row = $derived(view.running);
</script>

{#if row && nothingOpen()}
	<div class="strip" data-testid="row-strip">
		{#if view.thumbs[`robot.${row.robot}`]}
			<img src={view.thumbs[`robot.${row.robot}`]} alt="" />
		{/if}
		{#each row.cards as card, i (i)}
			<div class={{ card: true, now: i === row.at, done: i < row.at }} data-testid="run-{i}">
				<RowFace {card} />
			</div>
		{/each}
	</div>
{/if}

<style>
	.strip {
		position: fixed;
		top: 112px;
		left: max(16px, env(safe-area-inset-left));
		padding: 16px 12px 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.75);
		display: flex;
		align-items: center;
		gap: 10px;
		pointer-events: none;
	}
	img {
		width: 56px;
		height: 56px;
	}
	.card {
		position: relative;
		width: 68px;
		height: 68px;
		border-radius: 20px;
		border: 4px solid rgb(255 255 255 / 0.9);
		background: #fffdf6;
		display: grid;
		place-items: center;
		transition: scale 0.3s;
	}
	.now {
		border-color: #ffc400;
		scale: 1.15;
		box-shadow: 0 0 20px 8px #ffe066;
	}
	.done {
		opacity: 0.45;
	}
</style>
