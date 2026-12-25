<script lang="ts">
	import { voice } from '#lib/audio/voice.ts';
	import { islandWaits, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createDoorTool } from '#lib/input/doorTool.ts';
	import Face from './Face.svelte';

	// A guest wants to play on the child's island: the child says ✔ or ✖, when there is nothing else to answer.
	// The guest sees that it waits, and ✖ stops that.
	let { tool }: { tool: ReturnType<typeof createDoorTool> } = $props();

	const busy = $derived(
		view.race ||
			view.find ||
			view.hands ||
			islandWaits() ||
			view.ending ||
			view.intro ||
			view.waiting ||
			view.invite ||
			view.ask
	);
	const asked = $derived(view.door === 'asked');
	const knock = $derived(busy ? null : view.knock);
	const number = $derived(knock?.n);

	$effect(() => {
		if (number) voice.say('kopp.knock', 'kopp', true);
	});
</script>

{#if asked || knock}
	<div class="shade">
		<div class="card" data-testid={asked ? 'door-waiting' : 'door-card'}>
			<div class="row">
				{#if asked}
					<img src={view.thumbs.me} alt="" width="110" height="110" />
				{:else if knock}
					<Face look={knock.look} color={knock.color} />
				{/if}
				<span>👋🏝️</span>
				{#if asked}<span class="turning">⏳</span>{/if}
			</div>
			<div class="row">
				{#if !asked}
					<button
						class="yes"
						data-testid="door-yes"
						data-say="ui.yes"
						aria-label={et.ui.yes}
						onclick={() => tool.answer(true)}
					>
						✔️
					</button>
				{/if}
				<button
					data-testid="door-no"
					data-say="ui.no"
					aria-label={et.ui.no}
					onclick={() => (asked ? tool.giveUp() : tool.answer(false))}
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
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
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
