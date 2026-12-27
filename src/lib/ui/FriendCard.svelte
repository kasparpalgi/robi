<script lang="ts">
	import { islandWaits, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import Face from './Face.svelte';
	import Stars from './Stars.svelte';

	// A race, "Loe ja leia" or rock, paper, scissors with a friend on another computer: the friend asks (✔ or ✖), or this player waits for the answer (✖).
	let { accept, part }: { accept: () => void; part: () => void } = $props();

	const ICONS = { find: '🔤🔎', hands: '✊✋✌️' };
	const kind = $derived(view.waiting ?? view.invite?.kind);
</script>

{#if kind && (!view.race || view.race.step === 'over') && !view.garage && !islandWaits() && !view.ending && !view.intro}
	<div class="shade">
		<div class="card" data-testid={view.waiting ? 'friend-waiting' : 'friend-invite'}>
			<div class="who">
				{#if view.invite && !view.waiting}
					<Face {...view.invite.runner} />
				{:else}
					<img src={view.thumbs.me} alt="" width="110" height="110" />
				{/if}
				{#if kind === 'find' || kind === 'hands'}
					<span class="find">{ICONS[kind]}</span>
				{:else}
					<img src={view.thumbs[`race.${kind}`]} alt={et.races[kind]} width="220" height="220" />
				{/if}
				{#if view.waiting}<span class="wait">⏳</span>{/if}
			</div>
			{#if !view.waiting && kind !== 'find' && kind !== 'hands'}<Stars />{/if}
			<div class="buttons">
				{#if !view.waiting}
					<button
						class="yes"
						data-testid="friend-yes"
						data-say="ui.yes"
						aria-label={et.ui.yes}
						onclick={accept}
					>
						✔️
					</button>
				{/if}
				<button data-testid="friend-no" data-say="ui.no" aria-label={et.ui.no} onclick={part}>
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
		z-index: 5;
	}
	.card {
		padding: 20px;
		border-radius: 32px;
		background: rgb(255 255 255 / 0.95);
		display: grid;
		justify-items: center;
		gap: 16px;
	}
	.who,
	.buttons {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.find {
		font-size: 100px;
	}
	.wait {
		font-size: 90px;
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
