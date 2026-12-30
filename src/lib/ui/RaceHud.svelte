<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { touch } from '#lib/input/touch.ts';
	import { palette } from '#lib/render/palette.ts';
	import type { RaceKind } from '#lib/shared/save.ts';
	import { GAMES } from '#lib/sim/races/index.ts';
	import { rideOf } from '#lib/sim/races/types.ts';
	import Face from './Face.svelte';
	import Hand from './Hand.svelte';

	// The race on screen: 3-2-1, two bars, a hand on what to run to next, and 🏆 or a big 🔁. No text and no time.
	let {
		where,
		start,
		leave,
		more
	}: {
		where: (mark: string) => [number, number] | null;
		start: (kind: RaceKind) => void;
		leave: () => void;
		more: () => void; // to the card with all races
	} = $props();

	const race = $derived(view.race);
	const faces = $derived(race ? ['me', `robot.${GAMES[race.kind].rival}`] : []);
	const css = (color: number) => `#${palette.blocks[color].toString(16).padStart(6, '0')}`;
	/** 📯 is the jump of a car (sim/races/rally.ts), so Space honks too. Held a moment: the world ticks more slowly than the screen. */
	function honk() {
		touch.jump = true;
		setTimeout(() => (touch.jump = false), 120);
	}
</script>

{#if race}
	<div class="bars">
		{#each race.done as done, lane (lane)}
			<div class="bar" data-testid="race-bar-{lane}" data-done={done}>
				<div class="cells" style:--color={css(race.colors[lane])}>
					{#each { length: race.goals[lane] }, i (i)}
						<i class={{ full: race.goals[lane] - i <= done }}></i>
					{/each}
				</div>
				{#if lane && race.friend}
					<Face {...race.friend} size={56} />
				{:else}
					<img src={view.thumbs[faces[lane]]} alt="" width="56" height="56" />
				{/if}
			</div>
		{/each}
	</div>

	{#if race.step === 'count'}
		{#key race.left}<div class="count" data-testid="race-count">{race.left}</div>{/key}
	{:else if race.step === 'run'}
		<Hand marks={['race']} {where} up={race.close} />
		{#if race.horn}
			<button
				class="horn"
				data-testid="race-horn"
				data-read="ui.horn"
				aria-label={et.ui.horn}
				title={et.ui.horn}
				onpointerdown={honk}
			>
				📯
			</button>
		{/if}
	{:else}
		<div
			class={{ end: true, aside: rideOf(GAMES[race.kind]) }}
			data-testid={race.won ? 'race-won' : 'race-lost'}
		>
			{#if race.won}
				<div class="cup">🏆</div>
				{#if race.champion}
					<div class="champion" data-testid="race-champion" data-color={race.champion.color}>
						<Face {...race.champion} size={96} />
					</div>
				{/if}
				{#if !race.friend}<div class="stars">{'⭐'.repeat(race.level + 1)}</div>{/if}
			{/if}
			<div class="buttons">
				<button
					class={{ big: !race.won }}
					data-testid="race-again"
					data-say="ui.again"
					aria-label={et.ui.again}
					onclick={() => start(race.kind)}
				>
					🔁
				</button>
				{#if race.won}
					<button
						class="big"
						data-testid="race-more"
						data-say="ui.race"
						aria-label={et.ui.race}
						onclick={more}
					>
						🏆
					</button>
				{/if}
			</div>
		</div>
	{/if}

	<button
		class="leave"
		data-testid="race-leave"
		data-say="ui.close"
		aria-label={et.ui.close}
		title={et.ui.close}
		onclick={leave}
	>
		✖️
	</button>
{/if}

<style>
	.bars {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		display: flex;
		gap: 12px;
		padding: 10px;
		border-radius: 24px;
		background: rgb(255 255 255 / 0.6);
	}
	.bar {
		display: grid;
		justify-items: center;
		gap: 4px;
	}
	.cells {
		width: 44px;
		height: min(150px, 34vh);
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	i {
		flex: 1;
		border-radius: 6px;
		background: rgb(255 255 255 / 0.7);
		transition: background 0.2s;
	}
	.full {
		background: var(--color);
		box-shadow: inset 0 0 0 2px rgb(0 0 0 / 0.12);
	}
	.count {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		color: #fff;
		font:
			800 220px system-ui,
			sans-serif;
		text-shadow: 0 6px 24px rgb(0 0 0 / 0.45);
		pointer-events: none;
		animation: shrink 1s ease-in both;
	}
	@keyframes shrink {
		from {
			scale: 1.4;
		}
		to {
			scale: 0.7;
			opacity: 0.4;
		}
	}
	.end {
		position: fixed;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -60%);
		display: grid;
		justify-items: center;
		gap: 10px;
		z-index: 2;
	}
	/* The winner is in the middle (render/sea/ride.ts). */
	.aside {
		left: 36%;
	}
	.cup {
		font-size: min(150px, 30vh);
		line-height: 1;
		animation: bounce 0.7s ease-out infinite alternate;
	}
	@keyframes bounce {
		to {
			translate: 0 -14px;
			rotate: 6deg;
		}
	}
	.champion {
		display: grid;
		padding: 8px;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.85);
	}
	.stars {
		font-size: 44px;
		line-height: 1;
	}
	.buttons {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	button {
		min-width: 80px;
		height: 80px;
		padding: 0 14px;
		border-radius: 24px;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.8);
		font-size: 40px;
		line-height: 1;
		touch-action: manipulation;
	}
	.big {
		min-width: 130px;
		height: 130px;
		border-radius: 36px;
		font-size: 64px;
		background: rgb(255 223 107 / 0.95);
	}
	button:active {
		background: rgb(255 184 112 / 0.9);
	}
	/* Where the jump button of a touch screen is (Joystick.svelte). */
	.horn {
		position: fixed;
		right: max(28px, env(safe-area-inset-right));
		bottom: max(28px, env(safe-area-inset-bottom));
		width: 102px;
		height: 102px;
		border-radius: 50%;
		background: rgb(255 223 107 / 0.95);
		font-size: 48px;
		z-index: 1;
	}
	.leave {
		position: fixed;
		top: 16px;
		right: max(16px, env(safe-area-inset-right));
	}
</style>
