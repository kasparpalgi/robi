<script lang="ts">
	import { closePanels, view } from '#lib/game.svelte.ts';
	import { et } from '#lib/i18n/et.ts';
	import type { RowTool } from '#lib/input/rowTool.ts';
	import { sentenceOf } from '#lib/sim/robots/menu.ts';
	import { CONDITIONS, LONGEST, SHORTEST, cardsOf } from '#lib/sim/robots/row.ts';
	import PictureCard from './PictureCard.svelte';
	import { JOB_ICONS, WHEN_ICONS, pictureOf, thingName } from './pictures.ts';
	import RowFace from './RowFace.svelte';

	// 🃏: five places for cards, ▶, and the cards to choose from. A tap on two cards of the row swaps them.
	let { tool }: { tool: RowTool } = $props();

	const row = $derived(view.row!);
	const { robot, cards } = $derived(row);
	const full = $derived(cards.length === LONGEST);
</script>

<div class="panel" data-testid="row-card">
	<div class="row">
		{#if view.thumbs[`robot.${robot}`]}<img src={view.thumbs[`robot.${robot}`]} alt="" />{/if}
		{#each { length: LONGEST }, i (i)}
			{const card = $derived(cards[i])}
			<button
				class={{ slot: true, empty: !card, picked: row.picked === i, next: i === cards.length }}
				data-testid="slot-{i}"
				data-say={card && sentenceOf({ robot, ...card })}
				aria-label={card ? (card.thing ? thingName(card.thing) : et.jobs[card.job]) : String(i + 1)}
				disabled={!card}
				onclick={() => tool.tap(i)}
			>
				{#if card}<RowFace {card} />{:else if row.when && i === cards.length}{WHEN_ICONS[
						row.when
					]}❓{/if}
			</button>
		{/each}
		<button
			class="close"
			data-testid="row-close"
			data-say="ui.close"
			aria-label={et.ui.close}
			title={et.ui.close}
			onclick={closePanels}
		>
			✖️
		</button>
	</div>
	<div class="row">
		<button
			class="go"
			data-testid="row-start"
			data-say="ui.start"
			aria-label={et.ui.start}
			title={et.ui.start}
			disabled={cards.length < SHORTEST}
			onclick={tool.start}
		>
			▶
		</button>
		{#if row.picked !== null}
			<button
				data-testid="row-remove"
				data-say="ring.remove"
				aria-label={et.ring.remove}
				title={et.ring.remove}
				onclick={tool.remove}
			>
				🗑️
			</button>
		{/if}
	</div>
	{#if !full}
		<div class="cards">
			{#each cardsOf(robot) as card (`${card.job}.${card.thing}`)}
				{const { job, thing } = $derived(card)}
				<PictureCard
					id="card-{thing ?? job}"
					say={sentenceOf({ robot, job, thing })}
					read={thing ? `${thing in et.things ? 'things' : 'places'}.${thing}` : `jobs.${job}`}
					label={thing ? thingName(thing) : et.jobs[job]}
					{...thing ? pictureOf(job, thing) : { icon: JOB_ICONS[job] }}
					onclick={() => tool.add(card)}
				/>
			{/each}
			{#if !cards.some((c) => c.when)}
				{#each CONDITIONS as when (when)}
					<PictureCard
						id="when-{when}"
						say="conditions.{when}"
						label={et.conditions[when]}
						icon={WHEN_ICONS[when]}
						onclick={() => tool.when(when)}
					/>
				{/each}
			{/if}
		</div>
	{/if}
</div>

<style>
	.panel {
		position: fixed;
		top: 16px;
		left: max(16px, env(safe-area-inset-left));
		width: min(var(--panel, 560px), calc(100vw - 130px));
		max-height: calc(100vh - 32px);
		overflow-y: auto;
		padding: 16px 12px 12px;
		border-radius: 28px;
		background: rgb(255 255 255 / 0.8);
		display: flex;
		flex-direction: column;
		gap: 10px;
		z-index: 1;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
	}
	.row img {
		width: 64px;
		height: 64px;
	}
	button {
		position: relative;
		width: 72px;
		height: 72px;
		padding: 0;
		border-radius: 20px;
		border: 3px solid rgb(255 255 255 / 0.9);
		background: rgb(255 255 255 / 0.7);
		font-size: 30px;
		line-height: 1;
		touch-action: manipulation;
	}
	.slot {
		flex: 0 1 72px;
		min-width: 0;
		border-color: #7cc3e6;
		background: #fffdf6;
	}
	.empty {
		border-style: dashed;
		border-color: #b9b9c9;
		background: none;
	}
	.next {
		border-color: #ff9a3c;
	}
	.picked {
		border-color: #ff9a3c;
		translate: 0 -6px;
		box-shadow: 0 8px 14px rgb(0 0 0 / 0.25);
	}
	.close {
		margin-left: auto;
	}
	.go {
		width: 140px;
		height: 80px;
		border: 4px solid white;
		background: #5fc46a;
		color: white;
		font-size: 44px;
	}
	.go:disabled {
		opacity: 0.4;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--card, 116px), 1fr));
		gap: 8px;
	}
</style>
