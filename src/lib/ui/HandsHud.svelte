<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { createHandsTool } from '#lib/input/handsTool.ts';
	import { GOAL, HANDS, winnerOf, type Hand } from '#lib/shared/hands.ts';
	import Face from './Face.svelte';

	// Rock, paper, scissors: three big buttons, then both shake their fists on "kivi, paber, käärid" and show their hands.
	// Who wins the throw hops, and after a tie both fall over.
	let { tool, again }: { tool: ReturnType<typeof createHandsTool>; again: () => void } = $props();

	const ICONS: Record<Hand, string> = { rock: '✊', paper: '✋', scissors: '✌️' };
	const hands = $derived(view.hands!);
	const step = $derived(hands.step);
	const [mine, theirs] = $derived(hands.hands);
	const winner = $derived(
		step === 'over'
			? hands.wins.indexOf(GOAL)
			: step === 'show' && mine && theirs
				? winnerOf([mine, theirs])
				: undefined
	);
	/** What one holds up now. Before the count only the own choice is known. */
	const held = (hand: Hand | null) =>
		step === 'count' ? '✊' : hand ? ICONS[hand] : step === 'over' ? '🎉' : '🤔';
</script>

<div class="shade" data-testid="hands" data-step={step} data-n={hands.n}>
	<div class="card">
		<div class="stage">
			{#each hands.two as face, side (side)}
				<div
					class={{
						side: true,
						right: side === 1,
						count: step === 'count',
						hops: winner === side || step === 'over',
						falls: winner === null
					}}
					data-testid="hands-side-{side}"
					data-hand={step === 'show' ? hands.hands[side] : null}
				>
					<span class="wins" data-wins={hands.wins[side]}>
						{#each { length: GOAL }, i (i)}<i class={{ full: i < hands.wins[side] }}></i>{/each}
					</span>
					<span class="body">
						{#if face}<Face {...face} size={190} />
						{:else}<img src={view.thumbs['robot.piilu']} alt="" width="190" height="190" />{/if}
						{#key step === 'count' ? hands.beat : step}
							<span class="hand">
								{step === 'over' && winner === side ? '🏆' : held(hands.hands[side])}
							</span>
						{/key}
					</span>
				</div>
			{/each}
		</div>
		<div class="buttons">
			{#if step === 'over'}
				<button
					data-testid="hands-again"
					data-say="ui.again"
					aria-label={et.ui.again}
					onclick={again}
				>
					🔁
				</button>
			{:else}
				{#each HANDS as hand (hand)}
					<button
						class={{ mine: mine === hand }}
						data-testid="hands-{hand}"
						data-say="hands.{hand}"
						aria-label={et.hands[hand]}
						title={et.hands[hand]}
						disabled={step !== 'choose'}
						onclick={() => tool.choose(hand)}
					>
						{ICONS[hand]}
					</button>
				{/each}
			{/if}
		</div>
		<button
			class="close"
			data-testid="hands-leave"
			data-say="ui.close"
			aria-label={et.ui.close}
			onclick={tool.leave}
		>
			✖️
		</button>
	</div>
</div>

<style>
	.shade {
		--unit: min(1vw, 1.45vh);
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(59 59 79 / 0.35);
		z-index: 2; /* what a robot says is over it */
	}
	.card {
		margin-bottom: 8vh;
		padding: calc(var(--unit) * 2) calc(var(--unit) * 4);
		border-radius: 32px;
		background: linear-gradient(#bfe3fa, #eaf6ff);
		display: grid;
		justify-items: center;
		gap: calc(var(--unit) * 1.5);
	}
	.stage {
		display: flex;
		gap: calc(var(--unit) * 6);
	}
	.side {
		display: grid;
		justify-items: center;
		gap: 8px;
	}
	.wins {
		display: flex;
		gap: 8px;
	}
	i {
		width: calc(var(--unit) * 2.4);
		height: calc(var(--unit) * 2.4);
		border-radius: 50%;
		background: rgb(255 255 255 / 0.9);
		box-shadow: inset 0 0 0 2px rgb(0 0 0 / 0.12);
	}
	.full {
		background: #ffb870;
	}
	.body {
		position: relative;
		display: block;
		padding-right: calc(var(--unit) * 9);
	}
	.right .body {
		padding: 0 0 0 calc(var(--unit) * 9);
	}
	.body :global(img) {
		display: block;
		width: calc(var(--unit) * 20);
		height: auto;
		transform-origin: 50% 90%; /* the feet */
	}
	/* The hands are between the two. */
	.hand {
		position: absolute;
		right: 0;
		bottom: calc(var(--unit) * 3);
		font-size: calc(var(--unit) * 11);
		line-height: 1;
	}
	.right .hand {
		right: auto;
		left: 0;
		scale: -1 1;
	}
	.count .hand {
		animation: shake 0.7s ease-in-out;
	}
	@keyframes shake {
		45% {
			translate: 0 calc(var(--unit) * -7);
		}
		75% {
			translate: 0 0;
		}
	}
	.hops .body {
		animation: hop 0.35s ease-out infinite alternate;
	}
	.right.hops .body {
		animation-delay: 0.17s;
	}
	@keyframes hop {
		to {
			translate: 0 calc(var(--unit) * -3);
		}
	}
	.falls :global(img) {
		--to: -85deg;
		animation: fall 0.9s 0.4s cubic-bezier(0.5, 0, 0.7, 1.4) both;
	}
	.right.falls :global(img) {
		--to: 85deg;
	}
	@keyframes fall {
		to {
			rotate: var(--to);
		}
	}
	.buttons {
		display: flex;
		gap: calc(var(--unit) * 2);
	}
	button {
		width: calc(var(--unit) * 15);
		height: calc(var(--unit) * 14);
		border-radius: 28px;
		border: 5px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.8);
		font-size: calc(var(--unit) * 8.5);
		line-height: 1;
		touch-action: manipulation;
	}
	button:disabled {
		opacity: 0.4;
	}
	button.mine {
		opacity: 1;
		border-color: #ffb870;
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	.close {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		width: 80px;
		height: 80px;
		font-size: 40px;
	}
	/* A phone on its side: no room for a bubble under the card. */
	@media (max-height: 500px) {
		.shade {
			z-index: 3;
		}
		.card {
			margin: 0;
		}
	}
</style>
