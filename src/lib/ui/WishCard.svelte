<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';

	// ✨ Midagi muud: the robot waits for a wish in the child's own words. With voice input on, the child
	// holds 🎤 (TalkButton.svelte). Without it, a grown-up types it in the parent area. No text box here.
	const robot = $derived(view.wish!);
	const how = $derived(view.mic ? 'speak' : 'adult');
	$effect(() => voice.say(`wish.${how}`));
</script>

<div class="card" data-testid="wish-card">
	{#if view.thumbs[`robot.${robot}`]}
		<img src={view.thumbs[`robot.${robot}`]} alt={et.robots[robot]} width="120" height="120" />
	{:else}
		<span class="icon">🤖</span>
	{/if}
	<button class="icon" data-testid="wish-how" data-say="wish.{how}" aria-label={et.wish[how]}>
		{view.mic ? '✨🎤' : '✨🧑⌨️'}
	</button>
	<button
		class="close"
		data-testid="wish-close"
		data-say="ui.close"
		aria-label={et.ui.close}
		onclick={closePanels}
	>
		✖️
	</button>
	<p>{et.wish[how]}</p>
</div>

<style>
	.card {
		position: fixed;
		top: 108px;
		left: max(16px, env(safe-area-inset-left));
		width: min(480px, calc(100vw - 130px));
		padding: 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.85);
		display: grid;
		grid-template-columns: 120px 1fr 76px;
		align-items: center;
		gap: 8px;
		z-index: 1;
	}
	button {
		border: none;
		background: none;
		touch-action: manipulation;
	}
	.icon {
		font-size: 64px;
		line-height: 1.2;
	}
	.close {
		align-self: start;
		height: 76px;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 30px;
	}
	p {
		grid-column: 1 / -1;
		margin: 0;
		text-align: center;
		font:
			600 var(--text, 18px) system-ui,
			sans-serif;
		color: #3b3b4f;
	}
</style>
