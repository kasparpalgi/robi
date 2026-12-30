<script lang="ts">
	import { shown, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import { mayWrite } from '#lib/input/writeTool.ts';
	import type { RobotId } from '#lib/shared/save.ts';
	import { ROBOT_IDS } from '#lib/sim/robots/walk.ts';

	// The robots' faces open the command builder. 💡 has three ideas. They make room for a panel, and for a build being placed.
	// ⌨️ is for a word of the child's own, once it knows the letters.
	// 🛠️ is for an older child, who may change the game itself.
	// 🏆 has the races against them. It waits until the first five minutes are over.
	// 👥 brings a second player to this computer, and sends them away again (lib/pair.ts). A phone has no keys for two.
	// 👋 is for a guest, who asks to play on the child's island.
	let {
		open,
		think,
		race,
		pair,
		knock,
		write,
		make
	}: {
		open: (robot: RobotId) => void;
		think: () => void;
		race: () => void;
		pair: () => void;
		knock: () => void;
		write: () => void;
		make: () => void;
	} = $props();

	let keys = $state(false);
	$effect(() => void (keys = matchMedia('(any-pointer: fine)').matches));
</script>

{#if !view.placing && !view.order && !view.row && !view.wish && !view.writing && !view.making && !view.catalog && (shown('robots') || shown('race'))}
	<div class="bar">
		{#each view.visitor ? [] : ROBOT_IDS as r (r)}
			<button
				data-testid="face-{r}"
				data-say="robots.{r}"
				aria-label={et.robots[r]}
				title={et.robots[r]}
				onclick={() => open(r)}
			>
				{#if view.thumbs[`robot.${r}`]}
					<img src={view.thumbs[`robot.${r}`]} alt="" width="68" height="68" />
				{:else}
					🤖
				{/if}
			</button>
		{/each}
		{#if !view.visitor}<button
				data-testid="idea-button"
				class={{ on: view.ideas }}
				data-say="ui.idea"
				aria-label={et.ui.idea}
				title={et.ui.idea}
				onclick={think}
			>
				💡
			</button>{/if}
		{#if mayWrite() && !view.intro}
			<button
				data-testid="write-button"
				data-say="ui.write"
				aria-label={et.ui.write}
				title={et.ui.write}
				onclick={write}
			>
				⌨️
			</button>
		{/if}
		{#if shown('race') && !view.thinking && !view.menu}
			<button
				data-testid="race-button"
				class={{ on: view.challenge }}
				data-say="ui.race"
				aria-label={et.ui.race}
				title={et.ui.race}
				onclick={race}
			>
				🏆
			</button>
		{/if}
		{#if (keys || view.pair) && !view.visitor && shown('race') && !view.thinking && !view.menu}
			<button
				data-testid="pair-button"
				class={{ on: view.pair }}
				data-say="ui.pair"
				aria-label={et.ui.pair}
				title={et.ui.pair}
				onclick={pair}
			>
				👥
			</button>
		{/if}
		{#if view.door === 'open' && shown('race')}
			<button
				class="calls"
				data-testid="door-button"
				data-say="ui.visit"
				aria-label={et.ui.visit}
				title={et.ui.visit}
				onclick={knock}
			>
				👋
			</button>
		{/if}
		{#if view.maker && shown('race') && !view.thinking && !view.menu}
			<button
				data-testid="maker-button"
				data-say="ui.maker"
				aria-label={et.ui.maker}
				title={et.ui.maker}
				onclick={make}
			>
				🛠️
			</button>
		{/if}
	</div>
{/if}

<style>
	.bar {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		display: flex;
		gap: 12px;
	}
	button {
		width: 80px;
		height: 80px;
		padding: 0;
		border-radius: 24px;
		border: 3px solid rgb(255 255 255 / 0.85);
		background: rgb(255 255 255 / 0.5);
		font-size: 40px;
		line-height: 1;
		touch-action: manipulation;
	}
	.calls {
		animation: call 0.7s ease-in-out infinite alternate;
	}
	@keyframes call {
		to {
			box-shadow: 0 0 0 10px rgb(255 184 112 / 0.6);
		}
	}
	button:active,
	.on {
		background: rgb(255 184 112 / 0.9);
	}
</style>
