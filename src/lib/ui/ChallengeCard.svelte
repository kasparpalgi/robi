<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	// 🏆: the goal of the race as a picture, what to do as pictures, and how hard it is. A number of
	// stars opens when the one before it is won.
	let { start }: { start: (level: number) => void } = $props();

	const won = $derived(view.challenge?.won ?? 0);
</script>

<div class="card" data-testid="challenge">
	{#if view.thumbs.race}
		<img src={view.thumbs.race} alt="" data-testid="challenge-goal" />
	{/if}
	<div class="side">
		<p aria-hidden="true">🧱 ➜ 🏃 ➜ 🗼</p>
		{#each et.levels as name, level (level)}
			<button
				data-testid="level-{level}"
				class={{ last: level === view.challenge?.level, closed: level > won }}
				aria-label={name}
				title={name}
				onclick={() => start(level)}
			>
				<span>{'⭐'.repeat(level + 1)}</span>
				<span>{level < won ? '🏆' : level > won ? '🔒' : ''}</span>
			</button>
		{/each}
	</div>
	<button
		class="close"
		data-testid="challenge-close"
		data-say="ui.close"
		aria-label={et.ui.close}
		onclick={closePanels}
	>
		✖️
	</button>
</div>

<style>
	.card {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		max-width: calc(100vw - 130px);
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.85);
		display: flex;
		gap: 12px;
		z-index: 1;
	}
	img {
		width: min(320px, 34vw, calc(100vh - 140px));
		align-self: center;
		border-radius: 20px;
		background: linear-gradient(#bfe3fa, #eaf6ff);
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 220px;
	}
	p {
		margin: 0;
		font-size: 30px;
		text-align: center;
		white-space: nowrap;
	}
	button {
		flex: 1;
		min-height: 60px;
		padding: 0 14px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 34px;
		line-height: 1;
		touch-action: manipulation;
	}
	.last {
		border-color: #ffb870;
	}
	.closed span:first-child {
		opacity: 0.35;
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	.close {
		flex: none;
		width: 72px;
		height: 72px;
		justify-content: center;
		font-size: 30px;
	}
</style>
