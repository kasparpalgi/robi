<script lang="ts">
	import { view } from '#lib/game.svelte.ts';

	// A large card: a picture (`view.thumbs`) or an icon, and its name in small letters.
	let {
		id,
		say,
		read,
		label,
		picture = '',
		icon = '…',
		onclick
	}: {
		id: string; // the test id
		say: string; // the voice id a tap says
		read?: string; // the voice id of the label, when a tap says more than the label
		label: string;
		picture?: string;
		icon?: string;
		onclick: () => void;
	} = $props();
</script>

<button data-testid={id} data-say={say} data-read={read} {onclick}>
	{#if view.thumbs[picture]}
		<img src={view.thumbs[picture]} alt="" width="96" height="96" />
	{:else}
		<span class="icon">{icon}</span>
	{/if}
	<span>{label}</span>
</button>

<style>
	button {
		min-height: 136px;
		padding: 6px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: var(--text, 16px);
		font-weight: 600;
		color: #3b3b4f;
		touch-action: manipulation;
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	.icon {
		height: 96px;
		line-height: 96px;
		font-size: 64px;
	}
</style>
